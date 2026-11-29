<?php
/**
 * terminsuche – Online-Zahlung über Payrexx (Zahlungsseite von Payrexx, nur Weiterleitung; seit 2.60.0).
 *
 * Ablauf (seit 2.119.0 mit Tokenisierung, siehe checkoutUrl/charge):
 *  1. checkoutUrl(): erstellt serverseitig ein Payrexx-Gateway (Betrag, Referenz = Bestellnummer) und liefert dessen Adresse
 *     (https://<instanz>.payrexx.com/?payment=…). Karten-/TWINT-Daten werden nur auf der Seite von Payrexx eingegeben und
 *     berühren diesen Server nie. Es werden keine Skripte von Payrexx eingebunden.
 *  2. handleWebhook(): Payrexx meldet Statusänderungen per Webhook. Eine Meldung gilt NIE allein als Zahlungsbeweis:
 *       a) Ist ein Webhook-Schlüssel hinterlegt, muss die Signatur (HMAC-SHA256 über den unveränderten Body, Header
 *          «X-Webhook-Signature») stimmen – sonst wird die Anfrage verworfen, bevor irgendetwas abgefragt wird.
 *       b) Danach wird die Transaktion direkt bei Payrexx abgefragt (API, mit dem API-Schlüssel). Nur wenn Payrexx dort
 *          «confirmed», dieselbe Bestellnummer und den Betrag meldet, gilt die Zahlung als eingegangen. Eine gefälschte
 *          Meldung kann also keine Lizenz freischalten.
 *     Die Freischaltung selbst läuft wie bei allen Anbietern über LicenseService::markPaid() (in LicenseApi::webhook()).
 *
 * Abhängigkeiten: nur PHP-cURL (kein SDK, kein Composer). Der API-Schlüssel steht nie in Logs, Fehlermeldungen oder Antworten.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

final class PayrexxPayment implements PaymentProvider
{
    public const API = 'https://api.payrexx.com/v1.0/';
    public const CURRENCY = 'CHF';
    /** Gültigkeit eines erstellten Zahlungslinks in Minuten (der Link aus der E-Mail erstellt bei jedem Klick einen frischen) */
    public const GATEWAY_VALIDITY = 120;
    private const MAX_BODY = 100000;
    private const LANG = ['de' => 'de', 'ch' => 'de', 'fr' => 'fr', 'it' => 'it', 'en' => 'en'];

    /** @var callable|null Ersatz für cURL (Tests): fn(string $method, string $url, array $headers, ?string $body): array{0:int,1:string} */
    private $http;
    private array $cfg;
    /** @var array<string,string> Sprache → Adresse der Preise-Seite (ohne Query) */
    private array $returnUrls;
    /** Seit 2.80.0: Nummer des zuletzt erstellten Gateways (für die aktive Zahlungsprüfung bei der Rückkehr) */
    private ?int $lastGatewayId = null;
    /** Seit 2.119.0: Zahlungsseiten speichern das Zahlungsmittel (Tokenisierung). Option 'payrexxTokenize' = false nur für Tests/Rückfall. */
    private bool $tokenize = true;

    /** @param array $options LicenseConfig::options(): benötigt 'payrexx' (instance, key, secret) und optional 'returnUrls' */
    public function __construct(array $options, ?callable $http = null)
    {
        $this->cfg = (array) ($options['payrexx'] ?? []);
        $this->returnUrls = (array) ($options['returnUrls'] ?? []);
        // Test-Haken: Optionen enthalten in Produktion nie 'http' (LicenseConfig setzt es nicht)
        $this->http = $http ?? (\is_callable($options['http'] ?? null) ? $options['http'] : null);
        $this->tokenize = ($options['payrexxTokenize'] ?? true) !== false;
    }

    /** Sind Instanzname und API-Schlüssel plausibel eingetragen? (Der Webhook-Schlüssel ist empfohlen, aber optional.) */
    public static function configured(array $px): bool
    {
        return preg_match('/\A[A-Za-z0-9][A-Za-z0-9-]{1,59}\z/D', (string) ($px['instance'] ?? '')) === 1 && \strlen((string) ($px['key'] ?? '')) >= 8;
    }

    public function id(): string { return 'payrexx'; }

    // ---------------------------------------------------------------- Weiterleitung zur Zahlung
    /**
     * Erstellt ein Gateway und liefert dessen Adresse. Wirft bei Fehlern (der Aufrufer zeigt dann eine neutrale Meldung).
     * @param string $returnUrl Adresse der Preise-Seite für die Rückkehr; leer = aus den Optionen nach Sprache der Bestellung
     */
    public function checkoutUrl(array $order, string $returnUrl): ?string
    {
        $number = (string) $order['number'];
        if (preg_match('/\A[0-9]{4}-[0-9]{4,6}\z/D', $number) !== 1) throw new \RuntimeException('payrexx: bad order number');
        $lang = (string) ($order['lang'] ?? 'de');
        $ret = $returnUrl !== '' ? $returnUrl : (string) ($this->returnUrls[$lang] ?? $this->returnUrls['de'] ?? '');
        $b = (array) ($order['billing'] ?? []);

        $body = [
            'amount'      => (int) $order['amount'], // Rappen
            'currency'    => self::CURRENCY,
            'referenceId' => $number,
            'purpose'     => mb_substr(LicenseTexts::planName($lang, (string) $order['plan'], (string) $order['period']) . ' (' . $number . ')', 0, 100),
            'language'    => self::LANG[$lang] ?? 'de',
            'validity'    => self::GATEWAY_VALIDITY,
        ];
        if ($ret !== '') {
            $body['successRedirectUrl'] = self::withQuery($ret, 'ok', $number);
            $body['failedRedirectUrl']  = self::withQuery($ret, 'failed', $number);
            $body['cancelRedirectUrl']  = self::withQuery($ret, 'cancel', $number);
        }
        if ((float) ($order['vat_rate'] ?? 0) > 0) $body['vatRate'] = (float) $order['vat_rate'];
        // Seit 2.119.0 (Entscheid 22.11.2026, automatische Verlängerung): Jede Zahlungsseite speichert das Zahlungsmittel bei Payrexx (Tokenisierung,
        // «preAuthorization»). Payrexx meldet danach eine AUTORISIERTE Transaktion; belastet wird anschliessend vom Server (charge()) – sofort bei
        // Bestellung/Rechnung, bei Vereinsbestellungen erst nach der Freigabe, bei Verlängerungen automatisch. Kartendaten liegen nur bei Payrexx.
        // BACKWARD COMPATIBILITY: Vor 2.119.0 erstellte Zahlungsseiten (Einmalzahlung bzw. Reservation) werden weiterhin wie bisher geprüft.
        if ($this->tokenize) $body['preAuthorization'] = 1;
        elseif (LicenseService::needsReview($order)) $body['reservation'] = 1; // bisheriger Weg (nur mit tokenize=false, z. B. Tests)
        $email = (string) ($b['email'] ?? '');
        if ($email !== '') $body['fields'] = ['email' => ['value' => $email]];

        $res = $this->call('POST', 'Gateway/', $body);
        $g = self::first($res);
        $link = \is_array($g) ? (string) ($g['link'] ?? '') : '';
        $this->lastGatewayId = \is_array($g) && isset($g['id']) && preg_match('/\A[0-9]{1,12}\z/D', (string) $g['id']) === 1 ? (int) $g['id'] : null;
        if (!self::trustedLink($link)) throw new \RuntimeException('payrexx: unexpected gateway response');
        return $link;
    }

    /** Seit 2.80.0: ID des zuletzt mit checkoutUrl() erstellten Gateways (null, wenn Payrexx keine lieferte) */
    public function lastGatewayId(): ?int { return $this->lastGatewayId; }

    /**
     * Seit 2.80.0: Aktive Zahlungsprüfung ohne Webhook. Fragt das Gateway direkt bei Payrexx ab (mit dem API-Schlüssel); nur wenn
     * Payrexx dort «confirmed» und unsere Bestellnummer als Referenz meldet, gilt die Zahlung als eingegangen. Das Gateway wurde
     * von uns mit Betrag und Referenz erstellt – ein bestätigtes Gateway bedeutet daher die vollständige Zahlung dieser Bestellung.
     * @return array{order:string,ref:string,paid:bool,reserved?:bool}|null null = (noch) nicht bezahlt; reserved=true (seit 2.88.0) = nur reserviert, nicht belastet
     * @throws \RuntimeException bei Netzwerk-/API-Fehlern (der Aufrufer ignoriert sie und versucht es beim nächsten Mal erneut)
     */
    public function verifyGateway(int $id, string $number): ?array
    {
        if ($id < 1 || preg_match('/\A[0-9]{4}-[0-9]{4,6}\z/D', $number) !== 1) return null;
        $g = self::first($this->call('GET', 'Gateway/' . $id . '/'));
        $gs = \is_array($g) ? strtolower((string) ($g['status'] ?? '')) : '';
        if (!\is_array($g) || !\in_array($gs, ['confirmed', 'reserved', 'authorized'], true)) return null;
        if (self::reference($g) !== $number) return null;
        // Seit 2.119.0: Zahlungsmittel gespeichert (Tokenisierung) – noch nichts belastet. Die autorisierte Transaktion ist das «Token».
        if ($gs === 'authorized') {
            foreach ((array) ($g['invoices'] ?? []) as $inv) {
                foreach (\is_array($inv) ? (array) ($inv['transactions'] ?? []) : [] as $t) {
                    if (\is_array($t) && preg_match('/\A[0-9]{1,15}\z/D', (string) ($t['id'] ?? '')) === 1 && strtolower((string) ($t['status'] ?? 'authorized')) === 'authorized') {
                        return ['order' => $number, 'ref' => (string) $t['id'], 'paid' => false, 'authorized' => true];
                    }
                }
            }
            return null; // autorisiert, aber ohne erkennbare Transaktion: nicht raten
        }
        // Seit 2.88.0: Der Zustand der TRANSAKTION entscheidet (reserved = nur reserviert, confirmed = belastet). Eine reservierte Transaktion
        // gilt nie als bezahlt – auch dann nicht, wenn das Gateway selbst «confirmed» meldet.
        $tx = ''; $txReserved = '';
        foreach ((array) ($g['invoices'] ?? []) as $inv) {
            foreach (\is_array($inv) ? (array) ($inv['transactions'] ?? []) : [] as $t) {
                if (!\is_array($t) || preg_match('/\A[0-9]{1,15}\z/D', (string) ($t['id'] ?? '')) !== 1) continue;
                $ts = strtolower((string) ($t['status'] ?? $gs));
                if ($ts === 'reserved' && $txReserved === '') $txReserved = (string) $t['id'];
                if ($ts === 'confirmed' && $tx === '') $tx = (string) $t['id'];
            }
        }
        if ($txReserved !== '' && $tx === '') return ['order' => $number, 'ref' => $txReserved, 'paid' => false, 'reserved' => true];
        if ($gs === 'reserved') return null; // reserviert, aber ohne erkennbare Transaktion: nicht raten
        return ['order' => $number, 'ref' => $tx !== '' ? $tx : 'gw' . $id, 'paid' => true];
    }

    /**
     * Seit 2.88.0: Transaktion bei Payrexx abfragen (Beweis, nicht Webhook-Inhalt).
     * @return array{status:string,ref:string,amount:int|null,currency:string,fp:string}
     * @throws \RuntimeException bei Netzwerk-/API-Fehlern
     */
    public function transaction(int $id): array
    {
        if ($id < 1) throw new \RuntimeException('payrexx: bad transaction id');
        $real = self::first($this->call('GET', 'Transaction/' . $id . '/'));
        if (!\is_array($real)) throw new \RuntimeException('payrexx: transaction not found');
        $amt = $real['amount'] ?? ($real['invoice']['totalAmount'] ?? null);
        $inv = \is_array($real['invoice'] ?? null) ? $real['invoice'] : [];
        return [
            'status' => strtolower((string) ($real['status'] ?? '')), 'ref' => self::reference($real),
            'amount' => (\is_int($amt) || (\is_string($amt) && ctype_digit($amt))) ? (int) $amt : null,
            'currency' => strtoupper((string) ($real['currency'] ?? ($inv['currencyAlpha3'] ?? ($inv['currency'] ?? self::CURRENCY)))),
            'fp' => self::cardFingerprint($real), // seit 2.136.0 (additiv): Kartenmerkmal für den Widerrufs-Abgleich, '' wenn Payrexx keines meldet
        ];
    }

    /**
     * Seit 2.136.0 (Widerruf): Merkmal des Zahlungsmittels aus der Payrexx-Transaktion, NUR zum Wiedererkennen (der Aufrufer speichert ausschliesslich
     * einen gesalzenen Hash davon). Verwendet wird, was Payrexx als maskierte Kartennummer meldet (payment.cardNumber, z. B. «411111xxxxxx1111») samt
     * Marke und Ablaufdatum; nie eine vollständige Kartennummer. Meldet Payrexx nichts Brauchbares (z. B. TWINT), ist das Ergebnis '' (kein Abgleich).
     * HINWEIS: Aufbau der Antwort gegen das echte Payrexx-Konto noch zu bestätigen (Testserver hat nur Platzhalter) – darum defensiv gelesen.
     */
    private static function cardFingerprint(array $tx): string
    {
        $p = $tx['payment'] ?? null;
        if (!\is_array($p)) return '';
        $num = strtolower(preg_replace('/\s+/', '', (string) ($p['cardNumber'] ?? '')) ?? '');
        if (\strlen($num) < 8 || preg_match('/\d{4}/', $num) !== 1 || preg_match('/\A[0-9x*•.\-]+\z/u', $num) !== 1) return '';
        $digits = preg_replace('/\D/', '', $num) ?? '';
        if (\strlen($digits) > 10) return ''; // eine vollständige Nummer wird nie verwendet (Datenschutz)
        return strtolower((string) ($p['brand'] ?? '')) . '|' . $num . '|' . preg_replace('/\D/', '', (string) ($p['expiry'] ?? ''));
    }

    /**
     * Seit 2.136.0 (Widerruf): Belastete Transaktion bei Payrexx zurückerstatten (Payrexx-API «Refund a Transaction», POST Transaction/{id}/refund/).
     * Vorher wird die Transaktion bei Payrexx geprüft (Bestellnummer, Betrag, Währung, Status «confirmed»); nachher muss Payrexx «refunded» bzw.
     * «refund_pending» melden. Ist sie schon zurückerstattet, wird nicht erneut erstattet.
     * HINWEIS: gegen das echte Payrexx-Konto noch nicht getestet (Entscheid des Inhabers 29.11.2026: «direkt an»). Jeder unklare Ausgang wirft; der Aufrufer
     * erstattet dann NIE automatisch erneut, sondern meldet es zur manuellen Prüfung.
     * @return array{state:string} 'refunded' | 'pending' (Payrexx bearbeitet noch) | 'already' (war schon erstattet) | 'failed' (Payrexx lehnt ab, sicher nichts erstattet)
     * @throws \RuntimeException bei unklarem Ausgang (Netzwerk, unerwartete Antwort) oder wenn Bestellnummer/Betrag/Status nicht passen
     */
    public function refund(int $txId, int $amount, string $number): array
    {
        if ($txId < 1 || $amount < 1 || preg_match('/\A[0-9]{4}-[0-9]{4,6}\z/D', $number) !== 1) throw new \RuntimeException('payrexx: bad refund request');
        $t = $this->transaction($txId);
        if ($t['ref'] !== $number) throw new \RuntimeException('payrexx: reference mismatch');
        if ($t['currency'] !== self::CURRENCY || ($t['amount'] !== null && $t['amount'] !== $amount)) throw new \RuntimeException('payrexx: amount mismatch');
        if (\in_array($t['status'], ['refunded', 'refund_pending'], true)) return ['state' => 'already'];
        if ($t['status'] !== 'confirmed') throw new \RuntimeException('payrexx: transaction is ' . ($t['status'] !== '' ? $t['status'] : 'unknown') . ', not confirmed');
        try {
            $this->call('POST', 'Transaction/' . $txId . '/refund/', ['amount' => $amount]);
        } catch (\RuntimeException $e) {
            // Payrexx hat geantwortet und die Rückerstattung abgelehnt (HTTP 4xx) = sicher nichts erstattet. Netzwerk-/Serverfehler bleiben unklar.
            if (preg_match('/HTTP 4[0-9][0-9]/', $e->getMessage()) === 1) { error_log('terminsuche payrexx refund: ' . $e->getMessage()); return ['state' => 'failed']; }
            throw $e;
        }
        $after = $this->transaction($txId);
        if ($after['status'] === 'refunded') return ['state' => 'refunded'];
        if ($after['status'] === 'refund_pending') return ['state' => 'pending'];
        throw new \RuntimeException('payrexx: refund not confirmed (status ' . ($after['status'] !== '' ? $after['status'] : 'unknown') . ')');
    }

    /**
     * Seit 2.88.0: Reservierten Betrag belasten (nach der Freigabe im Backend). Es ist genau eine Belastung je Reservation möglich.
     * Vorher wird die Transaktion bei Payrexx geprüft (Bestellnummer, Betrag, Währung, Status «reserved»); nachher muss Payrexx «confirmed» melden,
     * sonst gilt die Belastung als gescheitert. Ist die Transaktion schon belastet (z. B. Wiederholung nach Abbruch), wird nicht erneut belastet.
     * HINWEIS: Die Payrexx-Dokumentation nennt für das Belasten sowohl «Charge a Pre-Authorized/Reserved Transaction» als auch «capture»; weil der genaue
     * Pfad auf dem echten Konto zu prüfen ist, werden beide nacheinander versucht – das Endergebnis entscheidet immer die Abfrage danach.
     * @return string 'charged' | 'already'
     * @throws \RuntimeException wenn nicht belastet werden konnte (Meldung ohne API-Schlüssel)
     */
    public function capture(int $txId, int $amount, string $number): string
    {
        $t = $this->transaction($txId);
        if ($t['ref'] !== $number) throw new \RuntimeException('payrexx: reference mismatch');
        if ($t['currency'] !== self::CURRENCY || ($t['amount'] !== null && $t['amount'] !== $amount)) throw new \RuntimeException('payrexx: amount mismatch');
        if ($t['status'] === 'confirmed') return 'already';
        if ($t['status'] !== 'reserved') throw new \RuntimeException('payrexx: transaction is ' . ($t['status'] !== '' ? $t['status'] : 'unknown') . ', not reserved');
        $err = null;
        foreach (['Transaction/' . $txId . '/', 'Transaction/' . $txId . '/capture/'] as $path) {
            try { $this->call('POST', $path, ['amount' => $amount]); $err = null; break; }
            catch (\Throwable $e) { $err ??= $e; }
        }
        $after = $this->transaction($txId);
        if ($after['status'] === 'confirmed') return 'charged';
        throw new \RuntimeException($err ? $err->getMessage() : 'payrexx: charge not confirmed (status ' . $after['status'] . ')');
    }

    /**
     * Seit 2.88.0: Reservation aufheben (Ablehnung/Verfall). Best Effort: Gelingt der API-Aufruf nicht, verfällt die Reservation von selbst
     * (je nach Kartenherausgeber nach ca. 7–30 Tagen) bzw. kann im Payrexx-Dashboard freigegeben werden.
     * @return bool true = Payrexx hat die Freigabe angenommen; false = nicht möglich/fehlgeschlagen (Aufrufer meldet das im Backend)
     */
    public function release(int $txId): bool
    {
        try {
            $t = $this->transaction($txId);
            if ($t['status'] !== 'reserved') return $t['status'] !== 'confirmed'; // schon aufgehoben/verfallen = gut; belastet = nicht freigebbar
            $this->call('POST', 'Transaction/' . $txId . '/release/', []);
            return true;
        } catch (\Throwable $e) {
            error_log('terminsuche payrexx release: ' . $e->getMessage());
            return false;
        }
    }

    /**
     * Seit 2.118.1: Zahlungsseite (Gateway) bei Payrexx löschen, damit sie nicht mehr bezahlt werden kann (vor dem Stornieren einer Rechnung).
     * Payrexx-API «Delete a Gateway» (DELETE Gateway/{id}/). Ein Gateway, das es nicht mehr gibt (abgelaufen/gelöscht, HTTP 404), gilt als erledigt.
     * HINWEIS: gegen das echte Payrexx-Konto noch zu bestätigen (Testserver hat nur Platzhalter).
     * @throws \RuntimeException bei Netzwerk-/API-Fehlern (der Aufrufer bricht dann ab, statt eine bezahlbare Seite zurückzulassen)
     */
    public function deleteGateway(int $id): void
    {
        if ($id < 1) return;
        try { $this->call('DELETE', 'Gateway/' . $id . '/'); }
        catch (\RuntimeException $e) { if (!str_contains($e->getMessage(), 'HTTP 404')) throw $e; }
    }

    /**
     * Seit 2.119.0: Gespeichertes Zahlungsmittel belasten (Payrexx «Charge a Pre-Authorized/Reserved Transaction» auf die autorisierte
     * Transaktion = Token; beliebig oft, je mit eigenem Betrag). Payrexx legt dafür eine NEUE Transaktion an.
     * @return array{state:string,tx:string,status:string} state: 'paid' (bestätigt) | 'pending' (noch nicht abgeschlossen) | 'failed' (abgelehnt)
     * @throws \RuntimeException nur bei unklarem Ausgang (Netzwerk, unerwartete Antwort) – der Aufrufer belastet dann NICHT sofort erneut
     */
    public function charge(int $token, int $amount, string $number, string $purpose): array
    {
        if ($token < 1 || $amount < 1 || preg_match('/\A[0-9]{4}-[0-9]{4,6}\z/D', $number) !== 1) throw new \RuntimeException('payrexx: bad charge request');
        try {
            $res = $this->call('POST', 'Transaction/' . $token . '/', ['amount' => $amount, 'purpose' => mb_substr($purpose, 0, 100), 'referenceId' => $number]);
        } catch (\RuntimeException $e) {
            // Payrexx hat geantwortet und die Belastung abgelehnt (HTTP 4xx mit Fehlermeldung) = sicher nicht belastet. Netzwerk-/Serverfehler bleiben unklar.
            if (preg_match('/HTTP 4[0-9][0-9]/', $e->getMessage()) === 1) return ['state' => 'failed', 'tx' => '', 'status' => 'error'];
            throw $e;
        }
        $t = self::first($res);
        $id = \is_array($t) ? (string) ($t['id'] ?? '') : '';
        if (preg_match('/\A[0-9]{1,15}\z/D', $id) !== 1) throw new \RuntimeException('payrexx: unexpected charge response');
        return ['state' => self::chargeState(strtolower((string) ($t['status'] ?? ''))), 'tx' => $id, 'status' => strtolower((string) ($t['status'] ?? ''))];
    }

    /** Seit 2.119.0: Stand einer laufenden Belastung (Transaktion) abfragen. @return array{state:string,status:string} */
    public function chargeStatus(int $txId): array
    {
        $t = $this->transaction($txId);
        return ['state' => self::chargeState($t['status']), 'status' => $t['status']];
    }

    /** Payrexx-Transaktionsstatus → paid | failed | pending (unbekannte Zustände gelten als «pending»: lieber warten als doppelt belasten) */
    private static function chargeState(string $s): string
    {
        if ($s === 'confirmed') return 'paid';
        if (\in_array($s, ['declined', 'error', 'cancelled', 'expired', 'refunded', 'chargeback', 'refund_pending', 'partially-refunded'], true)) return 'failed';
        return 'pending';
    }

    /** Nur https-Adressen auf payrexx.com sind als Weiterleitungsziel erlaubt (Schutz vor manipulierten Antworten). */
    public static function trustedLink(string $url): bool
    {
        $p = parse_url($url);
        if (!\is_array($p) || ($p['scheme'] ?? '') !== 'https' || isset($p['user']) || isset($p['port'])) return false;
        $h = strtolower((string) ($p['host'] ?? ''));
        return $h === 'payrexx.com' || str_ends_with($h, '.payrexx.com');
    }

    private static function withQuery(string $url, string $state, string $number): string
    {
        return $url . (str_contains($url, '?') ? '&' : '?') . 'pay=' . $state . '&n=' . rawurlencode($number);
    }

    // ---------------------------------------------------------------- Webhook
    /**
     * @return array{order:string,ref:string,paid:bool,amount?:int,currency?:string}|null
     *         null = abgelehnt (falsche Methode/Signatur, kaputte Daten oder Payrexx bestätigt die Zahlung nicht);
     *         paid=false = gültige, aber für uns irrelevante Meldung (anderer Typ, anderer Status, fremde Referenz) – wird mit 200 quittiert.
     * @throws ApiException 503, wenn Payrexx zur Rückfrage nicht erreichbar ist (Payrexx wiederholt den Webhook dann)
     */
    public function handleWebhook(Request $req, ?callable $beforeVerify = null): ?array
    {
        if ($req->method !== 'POST') return null;
        $raw = $req->rawBody;
        if ($raw === '' || \strlen($raw) > self::MAX_BODY) return null;

        // (a) Signatur über den unveränderten Body – bei hinterlegtem Schlüssel Pflicht
        // 2.74.1: Die Payrexx-Dokumentation beschreibt keine Webhook-Signatur. Wird dennoch ein Header mitgeschickt, wird er
        // geprüft (Fehler = verwerfen); fehlt er, entscheidet allein die Rückfrage bei Payrexx unter (b) – sie ist der Zahlungsbeweis.
        $secret = (string) ($this->cfg['secret'] ?? '');
        if ($secret !== '') {
            $sig = strtolower(trim($req->header('X-Webhook-Signature')));
            if (str_starts_with($sig, 'sha256=')) $sig = substr($sig, 7);
            if ($sig !== '' && !hash_equals(hash_hmac('sha256', $raw, $secret), $sig)) return null;
        }

        $data = self::parse($raw);
        if ($data === null) return null;
        $none = ['order' => '', 'ref' => '', 'paid' => false];
        $tx = $data['transaction'] ?? null;
        if (!\is_array($tx)) return $none; // z. B. Abo- oder Auszahlungs-Meldung: nicht unser Fall
        $id = (string) ($tx['id'] ?? '');
        if (preg_match('/\A[0-9]{1,15}\z/D', $id) !== 1) return null;
        $claimed = self::reference($tx);
        if (preg_match('/\A[0-9]{4}-[0-9]{4,6}\z/D', $claimed) !== 1) return $none; // fremde Zahlung auf demselben Payrexx-Konto
        $claimedStatus = strtolower((string) ($tx['status'] ?? ''));
        // Seit 2.88.0: auch «reserved» (Vereinsbestellung: Betrag reserviert, noch nicht belastet) wird – wie «confirmed» – bei Payrexx nachgefragt
        // Seit 2.119.0: auch «authorized» (Zahlungsmittel gespeichert, Tokenisierung)
        if (!\in_array($claimedStatus, ['confirmed', 'reserved', 'authorized'], true)) return $none; // wartend/abgebrochen/…: nichts zu tun

        // Seit 2.100.0 (SICHERHEIT, optional): Vorprüfung vor der Rückfrage – z. B. ob die Bestellnummer existiert, plus globales Budget
        // für Rückfragen. false = für uns irrelevant (200, keine Rückfrage). Ohne Vorprüfung verhält sich alles wie bisher.
        if ($beforeVerify !== null && $beforeVerify($claimed) === false) return $none;

        // (b) Rückfrage bei Payrexx: nur deren Antwort zählt, nicht der Webhook-Inhalt
        try {
            $real = self::first($this->call('GET', 'Transaction/' . $id . '/'));
        } catch (\Throwable $e) {
            error_log('terminsuche payrexx verify: ' . $e->getMessage());
            throw new ApiException('verify_unavailable', 503, ['Retry-After' => '60']);
        }
        if (!\is_array($real)) return null;
        if (strtolower((string) ($real['status'] ?? '')) !== $claimedStatus) return null;
        if (self::reference($real) !== $claimed) return null;
        // 2.74.1: Je nach Antwort steht der Betrag oben (amount) oder in invoice (totalAmount); Währung oben oder invoice.currencyAlpha3.
        $amt = $real['amount'] ?? ($real['invoice']['totalAmount'] ?? null);
        // Seit 2.119.0: Eine Autorisierung (Zahlungsmittel gespeichert) belastet nichts – der Betrag ist dafür ohne Bedeutung (wird nicht geprüft)
        if ($claimedStatus === 'authorized') return ['order' => $claimed, 'ref' => $id, 'paid' => false, 'authorized' => true];
        if (!\is_int($amt) && !(\is_string($amt) && ctype_digit($amt))) return null;
        $inv = \is_array($real['invoice'] ?? null) ? $real['invoice'] : [];
        $cur = strtoupper((string) ($real['currency'] ?? ($inv['currencyAlpha3'] ?? ($inv['currency'] ?? self::CURRENCY))));
        if ($claimedStatus === 'reserved') return ['order' => $claimed, 'ref' => $id, 'paid' => false, 'reserved' => true, 'amount' => (int) $amt, 'currency' => $cur];
        return ['order' => $claimed, 'ref' => $id, 'paid' => true, 'amount' => (int) $amt, 'currency' => $cur];
    }

    /** Bestellnummer (= unsere referenceId) aus einer Transaktion */
    private static function reference(array $tx): string
    {
        $r = $tx['referenceId'] ?? null;
        if (!\is_string($r) || $r === '') $r = $tx['invoice']['referenceId'] ?? '';
        return \is_string($r) ? $r : '';
    }

    /** JSON (Webhook-Typ «JSON») oder Formulardaten (Typ «PHP-Post») */
    private static function parse(string $raw): ?array
    {
        $head = ltrim($raw);
        if ($head === '') return null;
        if ($head[0] === '{') {
            try { $d = json_decode($raw, true, 32, JSON_THROW_ON_ERROR); } catch (\JsonException) { return null; }
            return \is_array($d) ? $d : null;
        }
        parse_str($raw, $d);
        return $d ?: null;
    }

    // ---------------------------------------------------------------- API
    /** Payrexx liefert {"status":"success","data":[{…}]}; liefert das erste Objekt oder null */
    private static function first(array $res): ?array
    {
        $d = $res['data'] ?? null;
        if (!\is_array($d)) return null;
        if (array_is_list($d)) return \is_array($d[0] ?? null) ? $d[0] : null;
        return $d;
    }

    /** @return array Antwort als Array; wirft bei Netzwerk-, HTTP- oder API-Fehlern (ohne den API-Schlüssel zu nennen) */
    private function call(string $method, string $path, ?array $body = null): array
    {
        $secret = (string) ($this->cfg['key'] ?? '');
        $query = ['instance' => (string) ($this->cfg['instance'] ?? '')];
        $headers = ['X-API-KEY: ' . $secret, 'Accept: application/json'];
        $payload = null;
        // 2.74.1: Signierung wie im offiziellen Payrexx-SDK: ApiSignature = Base64(HMAC-SHA256(http_build_query(Daten), API-Schlüssel)).
        // Bei POST als Formularfeld (application/x-www-form-urlencoded), bei GET als Query-Parameter.
        $data = $body ?? [];
        $sig = base64_encode(hash_hmac('sha256', http_build_query($data, '', '&'), $secret, true));
        if ($body !== null) {
            $data['ApiSignature'] = $sig;
            $headers[] = 'Content-Type: application/x-www-form-urlencoded';
            $payload = http_build_query($data, '', '&');
        } else {
            $query['ApiSignature'] = $sig;
        }
        $url = self::API . $path . '?' . http_build_query($query, '', '&', PHP_QUERY_RFC3986);
        [$code, $text] = $this->http ? ($this->http)($method, $url, $headers, $payload) : self::curl($method, $url, $headers, $payload);
        $json = json_decode($text, true);
        if ($code < 200 || $code >= 300 || !\is_array($json) || ($json['status'] ?? '') !== 'success') {
            $msg = \is_array($json) ? substr((string) ($json['message'] ?? ''), 0, 120) : '';
            throw new \RuntimeException('payrexx api ' . $method . ' ' . strtok($path, '/') . ': HTTP ' . $code . ($msg !== '' ? ' – ' . $msg : ''));
        }
        return $json;
    }

    /** @return array{0:int,1:string} */
    private static function curl(string $method, string $url, array $headers, ?string $payload): array
    {
        if (!\function_exists('curl_init')) throw new \RuntimeException('payrexx: PHP-cURL fehlt');
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_CUSTOMREQUEST => $method, CURLOPT_HTTPHEADER => $headers, CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 8, CURLOPT_TIMEOUT => 15, CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_PROTOCOLS => CURLPROTO_HTTPS, CURLOPT_USERAGENT => 'terminsuche.ch',
            // TLS-Prüfung bleibt auf dem Standard (aktiv) – nie abschalten
        ]);
        if ($payload !== null) curl_setopt($ch, CURLOPT_POSTFIELDS, $payload);
        $out = curl_exec($ch);
        if ($out === false) { $err = curl_error($ch); if (PHP_VERSION_ID < 80000) curl_close($ch); throw new \RuntimeException('payrexx: Verbindung fehlgeschlagen (' . substr($err, 0, 100) . ')'); }
        $code = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        if (PHP_VERSION_ID < 80000) curl_close($ch); // PHP 8.5 COMPATIBILITY: seit 8.0 wirkungslos, ab 8.5 veraltet
        return [$code, (string) $out];
    }
}
