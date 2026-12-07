<?php
/**
 * terminsuche – API für Premium (Bestellung, Rechnung, Lizenzprüfung), seit 2.24.0.
 * Aufruf: index.php?option=com_terminsuche&task=api.license&format=raw&action=<order|invoice|check|autorenew|period|webhook>
 *
 * SICHERHEIT (seit 2.128.0): Verwaltungsaktionen (autorenew, period, renew_pay, seats_order, billing, doc, Ersetzen des Team-Bereichs) verlangen neben dem
 * Lizenzschlüssel den Verwaltungscode («adminCode» im Body, nie in der Adresse); siehe LicenseService::requireAdmin(). Nur mit dem Schlüssel bleiben:
 * check, seats_quote, team_create (erstmals), Premium-Funktionen.
 *
 * Additiv: berührt die Umfrage-APIs (api.termin, api.form) nicht. Es werden keine Cookies gesetzt.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

final class LicenseApi
{
    public const MAX_BODY   = 8000;
    public const RATE_ORDER = 6;
    public const RATE_ORDER_DAY = 15; // seit 2.46.2: Bestellungen je Client und Tag
    public const RATE_CHECK = 40;

    private Support $s;
    private LicenseService $svc;
    /** Antwort-Header */
    public array $headers = [];
    /** Binärantwort (PDF): ['type'=>…,'body'=>…,'name'=>…] */
    public ?array $raw = null;

    /** @param array $options siehe LicenseService; zusätzlich: enabled (Bestellung möglich) */
    public function __construct(private Db $db, private Request $req, private array $options = [], private ?Mailer $mailer = null)
    {
        $this->s = new Support($db, $req);
        $this->svc = new LicenseService($db, $options, $mailer);
    }

    public function service(): LicenseService { return $this->svc; }

    /** Seit 2.137.0: Konto-Prüfung für Bestellungen (nur lesend; gleiche Datenbank, Optionen kommen aus ApiController::license()). */
    private function formApi(): FormApi
    {
        return new FormApi($this->db, $this->req, [
            'allowMail' => $this->options['allowMail'] ?? true, 'allowComfort' => $this->options['allowComfort'] ?? true,
            'escrowSecret' => (string) ($this->options['escrowSecret'] ?? ''), 'legacyAccDir' => (string) ($this->options['legacyAccDir'] ?? ''),
            'mailer' => $this->mailer, 'baseUrl' => (string) ($this->options['baseUrl'] ?? ''), 'licenses' => $this->svc,
            'mailProof' => $this->options['mailProof'] ?? true, // seit 2.144.0
        ]);
    }

    /** @return array{0:int,1:?array} */
    public function handle(): array
    {
        $this->headers = TerminApi::securityHeaders((string) ($this->req->server['HTTP_HOST'] ?? ''));
        if ($this->req->method === 'OPTIONS') {
            $this->headers += ['Access-Control-Allow-Methods' => 'GET, POST', 'Access-Control-Allow-Headers' => 'Content-Type', 'Access-Control-Max-Age' => '86400'];
            return [204, null];
        }
        try {
            // Seit 2.119.0: der Zufallsaufruf erstellt nur Rechnungen und markiert Abläufe; belastet wird ausschliesslich über Cron/Backend (keine Wartezeit für Besucher)
            if (random_int(1, 25) === 1) { try { $this->svc->runBilling(null, false); } catch (\Throwable $e) { error_log('terminsuche billing: ' . $e->getMessage()); } }
            return match ($this->req->action) {
                'order'     => $this->order(),
                'quote'     => $this->quote(),
                'invoice'   => $this->invoice(),
                'check'     => $this->check(),
                'billing'   => $this->billing(), 'doc' => $this->doc(), // seit 2.89.12: Belege im Konto
                'autorenew' => $this->autoRenew(),
                'period'    => $this->period(), // seit 2.118.0: Abrechnungsrhythmus ab der nächsten Verlängerung (Mein Konto)
                'renew_pay' => $this->renewPay(), // seit 2.119.0: Zahlungslink für die offene Verlängerungsrechnung (Mein Konto)
                'webhook'   => $this->webhook(),
                'pay'       => $this->pay(), // seit 2.60.0
                'order_status' => $this->orderStatus(), // seit 2.76.0: Schlüssel nach bestätigter Online-Zahlung
                'seats_quote' => $this->seatsQuote(), 'seats_order' => $this->seatsOrder(), // seit 2.65.0: Konten nachträglich erweitern
                'withdraw_info' => $this->withdrawInfo(), 'withdraw' => $this->withdraw(), // seit 2.136.0: 14-Tage-Widerruf (Mein Konto, Mein Abo)
                'admin_send' => $this->adminSend(), // seit 2.128.0: neuen Verwaltungscode an die Rechnungsadresse senden
                'team_create' => $this->teamCreate(), 'team_get' => $this->teamGet(), 'team_save' => $this->teamSave(), 'team_delete' => $this->teamDelete(), // seit 2.33.0
                default     => throw new ApiException('unknown_action', 404),
            };
        } catch (ApiException $e) {
            foreach ($e->headers as $k => $v) $this->headers[$k] = $v;
            return [$e->status, ['error' => $e->errorCode] + $e->extra];
        }
    }

    // ---------------------------------------------------------------- Eingaben
    private static function field(array $b, string $k, int $min, int $max): string
    {
        $v = trim(preg_replace('/\s+/u', ' ', Support::str($b, $k)) ?? '');
        if (preg_match('/[\x00-\x1F\x7F]/', $v) === 1) throw new ApiException('bad_' . $k);
        $len = mb_strlen($v);
        if ($len < $min || $len > $max) throw new ApiException('bad_' . $k);
        return $v;
    }

    /** @return array{plan:string,seats:int,period:string,lang:string,terms:bool,billing:array} */
    private function validateOrder(array $b): array
    {
        if (!($this->options['enabled'] ?? false) || !$this->svc->ready()) throw new ApiException('orders_disabled', 503);
        if (Support::str($b, 'website') !== '') throw new ApiException('bad_request'); // Honigtopf
        if (($b['accept'] ?? false) !== true) throw new ApiException('accept_required');
        // Seit 2.135.6: AGB gelesen und akzeptiert – serverseitig erzwungen (nur das boolesche true zählt, kein Browser-Verlass).
        if (($b['terms'] ?? false) !== true) throw new ApiException('terms_required');
        $plan = Support::str($b, 'plan'); $period = Support::str($b, 'period');
        if (!Pricing::orderable($plan)) throw new ApiException('bad_plan');
        if (!\in_array($period, Pricing::PERIODS, true)) throw new ApiException('bad_period');
        // Seit 2.50.0: QR-Rechnung nur für Jahresabos; Monatsabos folgen mit einer Online-Zahlung.
        // Seit 2.60.0: mit aktiver Online-Zahlung (Payrexx) sind Monatsabos möglich – der Vereinsrabatt gilt weiterhin nur für Jahresabos.
        $club = ($b['club'] ?? false) === true;
        if ($period !== 'year' && (!$this->online() || $club)) throw new ApiException('month_unavailable');
        // Seit 2.88.0: Vereinsbestellung mit manueller Freigabe. Vereinsname und Nachweis (Link zur Vereinswebseite oder zu einem Beleg) sind Pflicht; die Zahlung
        // wird bei Payrexx nur RESERVIERT und erst nach der Freigabe im Backend belastet. Ohne Online-Zahlung ist das nicht möglich (keine Reservation).
        $clubName = ''; $clubProof = '';
        if ($club) {
            if (!$this->online()) throw new ApiException('club_unavailable', 503);
            $clubName = self::field($b, 'clubname', 2, 100);
            $clubProof = self::proofUrl(Support::str($b, 'clubproof'));
        }
        // Seit 2.65.0: Team 2–10 Konten, Organisation ab 10 Konten (ohne Obergrenze), Pro 1 Konto
        $seats = $plan === 'pro' ? 1 : (int) ($b['seats'] ?? 0);
        if ($seats < Pricing::minSeats($plan) || $seats > Pricing::maxSeats($plan)) throw new ApiException('bad_seats');
        $country = strtoupper(Support::str($b, 'country') ?: 'CH');
        if (!\in_array($country, LicenseService::COUNTRIES, true)) throw new ApiException('bad_country');
        $zip = self::field($b, 'zip', 4, 10);
        if (\in_array($country, ['CH', 'LI'], true) && preg_match('/\A[0-9]{4}\z/D', $zip) !== 1) throw new ApiException('bad_zip');
        $email = strtolower(trim(Support::str($b, 'email')));
        if (!FormApi::validEmail($email)) throw new ApiException('bad_email');
        $company = trim(preg_replace('/\s+/u', ' ', Support::str($b, 'company')) ?? '');
        if (mb_strlen($company) > 70 || preg_match('/[\x00-\x1F\x7F]/', $company) === 1) throw new ApiException('bad_company');
        $nr = trim(Support::str($b, 'nr'));
        if (mb_strlen($nr) > 16 || preg_match('/[\x00-\x1F\x7F]/', $nr) === 1) throw new ApiException('bad_nr');
        $lang = Support::str($b, 'lang'); if (!\in_array($lang, ['de', 'ch', 'fr', 'it', 'en'], true)) $lang = 'de';
        return [
            'plan' => $plan, 'seats' => $seats, 'period' => $period, 'lang' => $lang, 'terms' => true,
            'billing' => [
                'company' => $company, 'name' => self::field($b, 'name', 2, 70), 'street' => self::field($b, 'street', 2, 70), 'nr' => $nr,
                'zip' => $zip, 'city' => self::field($b, 'city', 2, 35), 'country' => $country, 'email' => $email,
            ] + ($club ? ['club' => true, 'clubReview' => true, 'clubName' => $clubName, 'clubProof' => $clubProof] : []),
        ];
    }

    /**
     * Seit 2.88.0: Nachweis-Link des Vereins (Webseite, Registereintrag …). Ohne Schema wird https:// ergänzt. Erlaubt sind nur http(s)-Adressen mit
     * Domain, ohne Zugangsdaten in der Adresse und ohne Leer-/Steuerzeichen (die Adresse wird im Backend angezeigt und angeklickt).
     */
    private static function proofUrl(string $v): string
    {
        $v = trim($v);
        if ($v !== '' && preg_match('#\A[a-z][a-z0-9+.-]*:#i', $v) !== 1) $v = 'https://' . $v;
        if ($v === '' || mb_strlen($v) > 300 || preg_match('/[\x00-\x20\x7F<>"\\\\]/u', $v) === 1) throw new ApiException('bad_clubproof');
        $p = parse_url($v);
        $host = \is_array($p) ? (string) ($p['host'] ?? '') : '';
        if (!\is_array($p) || !\in_array(strtolower((string) ($p['scheme'] ?? '')), ['http', 'https'], true) || isset($p['user']) || isset($p['pass'])
            || $host === '' || !str_contains($host, '.') || str_ends_with($host, '.') || str_starts_with($host, '.')) throw new ApiException('bad_clubproof');
        return $v;
    }

    // ---------------------------------------------------------------- Aktionen
    private function order(): array
    {
        $this->s->requireMethod('POST'); $this->s->validateOrigin();
        $this->s->rateLimit('lic_order', self::RATE_ORDER);
        $this->s->rateLimit('lic_order_day', self::RATE_ORDER_DAY, 86400); // seit 2.46.2
        $raw = $this->s->jsonBody(self::MAX_BODY);
        $in = $this->validateOrder($raw);
        // Seit 2.137.0 (Entscheid des Inhabers 29.11.2026): Bestellung nur mit Konto, serverseitig erzwungen.
        // Seit 2.150.0: jedes Konto mit E-Mail (Komfort ist Standard, «Ultra-sicher» bewusst wählbar), siehe FormApi::requireComfortAccount().
        // BACKWARD COMPATIBILITY: Option «Konto bei Bestellung» (acc_required, Standard Ja) = Notausschalter; «Nein» = Verhalten wie 2.136.1. Bestehende Lizenzen,
        // Bestellungen und die Verwaltungsaktionen (Erweiterung, Verlängerung, Widerruf) sind nicht betroffen. Eine bereits geöffnete Bestellseite mit altem Skript
        // sendet keinen Kontonachweis und erhält «account_required» – Seite neu laden genügt.
        if (($this->options['accRequired'] ?? true) !== false) {
            $acc = \is_array($raw['acc'] ?? null) ? $raw['acc'] : [];
            $this->formApi()->requireComfortAccount($acc, (string) $in['billing']['email']);
        } else {
            // Seit 2.144.0: Bestellung ohne Konto (Notausschalter «Konto bei Bestellung» = Nein) nur mit vom Server bestätigter Rechnungsadresse.
            $fa = $this->formApi();
            if ($fa->mvActive() && !$fa->mvProofOk((string) $in['billing']['email'], Support::str($raw, 'mailProof'))) throw new ApiException('mail_unverified', 403);
        }
        $res = $this->svc->createOrder($in);
        $o = $res['order'];
        $prov = Payments::provider((string) ($this->options['provider'] ?? 'invoice'), $this->options);
        // Seit 2.60.0: Bei Payrexx wird das Gateway erst beim Klick auf «Jetzt bezahlen» erstellt (Aktion «pay»): So bleibt die Bestellung
        // auch bei einer Störung bei Payrexx gültig, und es entstehen keine mehrfachen Zahlungslinks für dieselbe Bestellung.
        $online = $prov !== null && $prov->id() === 'payrexx';
        $redirect = ($prov && !$online) ? $prov->checkoutUrl($o, '') : null;
        // Seit 2.76.0: Bei Online-Zahlung (Payrexx) gibt es vor der bestätigten Zahlung weder Schlüssel noch Rechnungslink noch Mail (deferred);
        // Schlüssel und Quittung kommen erst über «order_status» bzw. die Mail nach dem Webhook.
        if (!empty($res['deferred']) && $online) {
            return [201, ['ok' => true, 'deferred' => true, 'number' => $o['number'], 'amount' => $o['amount'], 'due' => $o['due_at'],
                          'payUrl' => $this->svc->payUrl($o, (string) $o['token'])]];
        }
        return [201, [
            'ok' => true, 'number' => $o['number'], 'key' => LicenseService::formatKey((string) $res['key']), 'amount' => $o['amount'],
            'admin' => !empty($res['admin']) ? LicenseService::formatAdmin((string) $res['admin']) : null, // seit 2.128.0
            'due' => $o['due_at'], 'mailSent' => (int) ($this->db->one('SELECT mail_sent FROM ' . $this->db->t('orders') . ' WHERE seq = ?', [$o['seq']])['mail_sent'] ?? 0) === 1,
            'redirect' => $redirect,
        ] + ($this->svc->qrOff() ? [] : ['invoiceUrl' => $this->svc->invoiceUrl($o, (string) $o['token'])]) // seit 2.75.0: ohne QR-Rechnung kein Rechnungslink
          + ($online ? ['payUrl' => $this->svc->payUrl($o, (string) $o['token'])] : [])];
    }

    /**
     * Seit 2.76.0: Status einer Bestellung (Bestellnummer + Token aus dem Zahlungslink). Den Lizenzschlüssel liefert die Antwort ausschliesslich,
     * wenn die Zahlung bestätigt ist (Bestellung «paid», gebucht durch den geprüften Webhook oder von Hand im Backend).
     */
    private function orderStatus(): array
    {
        $this->s->requireMethod('POST'); $this->s->validateOrigin();
        $this->s->rateLimit('lic_ostat', 90);
        $b = $this->s->jsonBody(self::MAX_BODY);
        $n = Support::str($b, 'n'); $t = Support::str($b, 't');
        if (preg_match('/\A[0-9]{4}-[0-9]{4,6}\z/D', $n) !== 1) throw new ApiException('not_found', 404);
        $o = $this->svc->orderByNumber($n);
        if (!$o || !$this->svc->tokenOk($o, $t)) throw new ApiException('not_found', 404);
        $o = $this->syncPayrexx($o); // 2.80.0: Zahlung aktiv bei Payrexx prüfen (nicht nur auf den Webhook warten)
        $out = ['ok' => true, 'paid' => $o['status'] === 'paid', 'status' => (string) $o['status'], 'number' => $o['number'], 'amount' => $o['amount']];
        if ($out['paid']) {
            $k = $this->svc->deferredKey($o);
            if ($k !== null) {
                $out['key'] = LicenseService::formatKey($k);
                $a = $this->svc->deferredAdmin($o); if ($a !== null) $out['admin'] = LicenseService::formatAdmin($a); // seit 2.128.0
            }
        }
        return [200, $out];
    }

    /** Ist die Online-Zahlung (Payrexx) aktiv? (Anbieter «payrexx» in den Optionen gewählt und Zugangsdaten vollständig) */
    private function online(): bool
    {
        return ($this->options['provider'] ?? 'invoice') === 'payrexx' && PayrexxPayment::configured((array) ($this->options['payrexx'] ?? []));
    }

    /**
     * Seit 2.60.0: «Jetzt bezahlen» – erstellt bei Payrexx ein Gateway für die offene Bestellung und leitet dorthin weiter (302).
     * Zugriff nur mit Bestellnummer und Token (wie die Rechnung). Bei jedem Problem geht es zurück auf die Preise-Seite mit einer
     * neutralen Meldung (pay=…); Details stehen nur im Server-Log.
     */
    private function pay(): array
    {
        $this->s->requireMethod('GET');
        $this->s->rateLimit('lic_pay', 20);
        $n = (string) ($this->req->query['n'] ?? ''); $t = (string) ($this->req->query['t'] ?? '');
        if (preg_match('/\A[0-9]{4}-[0-9]{4,6}\z/D', $n) !== 1) throw new ApiException('not_found', 404);
        $o = $this->svc->orderByNumber($n);
        $prov = Payments::provider('payrexx', $this->options);
        if (!$o || !$prov || !$this->svc->tokenOk($o, $t)) throw new ApiException('not_found', 404);
        $back = (string) (((array) ($this->options['returnUrls'] ?? []))[$o['lang']] ?? ((array) ($this->options['returnUrls'] ?? []))['de'] ?? '');
        $to = static fn (string $state): string => $back . (str_contains($back, '?') ? '&' : '?') . 'pay=' . $state . '&n=' . rawurlencode($n);
        $this->headers['Cache-Control'] = 'no-store'; $this->headers['X-Robots-Tag'] = 'noindex';
        // Seit 2.100.0 (SICHERHEIT): veraltete Erweiterungsrechnung (Lizenz inzwischen verlängert) nicht mehr bezahlen lassen
        if ($this->svc->seatsOrderStale($o)) { $this->svc->cancelOrder((int) $o['seq'], 'system', 'Erweiterung veraltet (Lizenz verlängert)'); $o['status'] = 'cancelled'; }
        if ($o['status'] !== 'open') return $this->redirect($back !== '' ? $to($o['status'] === 'paid' ? 'ok' : 'closed') : null);
        try {
            $url = $prov->checkoutUrl($o, '');
        } catch (\Throwable $e) {
            error_log('terminsuche payrexx gateway: ' . $e->getMessage());
            $this->svc->log((int) $o['license_seq'], (int) $o['seq'], 'pay_start_failed', 'system', ['number' => $o['number']]);
            return $this->redirect($back !== '' ? $to('failed') : null);
        }
        // Seit 2.80.0: Gateway merken, damit die Zahlung bei der Rückkehr aktiv bei Payrexx geprüft werden kann (unabhängig vom Webhook)
        if ($prov instanceof PayrexxPayment && $prov->lastGatewayId() !== null) {
            try { $this->svc->addGatewayId((int) $o['seq'], (int) $prov->lastGatewayId()); } catch (\Throwable $e) { error_log('terminsuche payrexx gateway ref: ' . $e->getMessage()); }
        }
        return $this->redirect($url);
    }

    /**
     * Seit 2.80.0: Aktive Zahlungsprüfung. Ist die Bestellung noch offen, fragt der Server die gemerkten Payrexx-Gateways direkt bei
     * Payrexx ab (API-Schlüssel, Antwort von Payrexx ist der Beweis). Bestätigt Payrexx die Zahlung, wird sofort freigeschaltet und die
     * Mail mit Quittung und Lizenzschlüssel verschickt – ohne auf den Webhook zu warten. Der Webhook bleibt als zweiter Weg bestehen;
     * markPaid() ist idempotent (nur die erste Meldung schaltet frei und verschickt die Mail).
     */
    private function syncPayrexx(array $o): array
    {
        if ($o['status'] !== 'open' || !$this->online()) return $o;
        $ids = LicenseService::gatewayIds((string) $o['provider_ref']);
        $prov = Payments::provider('payrexx', $this->options);
        if (!$ids || !($prov instanceof PayrexxPayment)) return $o;
        foreach (\array_slice($ids, 0, 3) as $id) {
            try {
                $r = $prov->verifyGateway($id, (string) $o['number']);
            } catch (\Throwable $e) {
                error_log('terminsuche payrexx gateway check: ' . $e->getMessage());
                continue;
            }
            if ($r === null) continue;
            if (($r['authorized'] ?? false) === true) { // seit 2.119.0: Zahlungsmittel gespeichert → sofort belasten bzw. (Verein) Freigabe abwarten
                $this->svc->onAuthorized((int) $o['seq'], (string) $r['ref'], 'return:payrexx');
                return $this->svc->orderByNumber((string) $o['number']) ?? $o;
            }
            if (($r['reserved'] ?? false) === true) { // seit 2.88.0: nur reserviert (Vereinsbestellung) → wartet auf Freigabe, nie bezahlt
                $this->svc->markReserved((int) $o['seq'], (string) $r['ref'], 'return:payrexx');
                return $this->svc->orderByNumber((string) $o['number']) ?? $o;
            }
            $this->svc->markPaid((int) $o['seq'], 'payrexx', $r['ref'], null, 'return:payrexx');
            return $this->svc->orderByNumber((string) $o['number']) ?? $o;
        }
        return $o;
    }

    /** 302-Antwort; ohne Ziel eine neutrale Fehlerantwort (nie ein offenes Weiterleiten auf frei wählbare Adressen) */
    private function redirect(?string $url): array
    {
        if ($url === null || $url === '') throw new ApiException('pay_unavailable', 503);
        $this->headers['Location'] = $url;
        return [302, null];
    }

    /** Preisauskunft für das Bestellformular (keine Speicherung) */
    private function quote(): array
    {
        $this->s->requireMethod('GET');
        $this->s->rateLimit('lic_quote', 120);
        $plan = (string) ($this->req->query['plan'] ?? '');
        if (!Pricing::orderable($plan)) throw new ApiException('bad_plan');
        $seats = $plan === 'pro' ? 1 : (int) ($this->req->query['seats'] ?? 0);
        if ($seats < Pricing::minSeats($plan) || $seats > Pricing::maxSeats($plan)) throw new ApiException('bad_seats');
        $club = (string) ($this->req->query['club'] ?? '') === '1'; // seit 2.50.0
        $p = $this->svc->pricing(); $out = [];
        foreach (Pricing::PERIODS as $per) $out[$per] = $p->amount($plan, $seats, $per, $club);
        // 'flat' bleibt als Feld erhalten (BACKWARD COMPATIBILITY: ältere Seitenskripte lesen es), gilt seit 2.65.0 nie mehr
        return [200, ['plan' => $plan, 'seats' => $seats, 'club' => $club, 'amounts' => $out, 'flat' => false, 'min' => Pricing::minSeats($plan), 'max' => Pricing::maxSeats($plan)]];
    }

    // ---------------------------------------------------------------- Konten nachträglich erweitern (seit 2.65.0)
    /** Lizenz aus dem Schlüssel; nur Team/Organisation, aktiv, nicht manuell ausgestellt */
    private function extendableLicense(array $b): array
    {
        $lic = $this->svc->byKey(Support::str($b, 'key'));
        if (!$lic) throw new ApiException('unknown_key', 404);
        if (!$this->svc->canExtend($lic)) throw new ApiException('seats_unavailable', 409);
        $seats = $b['seats'] ?? null;
        if (!\is_int($seats) || $seats <= $lic['seats'] || $seats > Pricing::maxSeats((string) $lic['plan'])) throw new ApiException('bad_seats');
        return [$lic, $seats];
    }

    /** Seit 2.128.0: Verwaltungscode aus dem Body prüfen (wirft 403/503, siehe LicenseService::requireAdmin) */
    private static function admin(array $lic, array $b): void
    {
        LicenseService::requireAdmin($lic, Support::str($b, 'adminCode'));
    }

    /**
     * Seit 2.128.0: neuen Verwaltungscode an die Rechnungsadresse senden (Code verloren oder Lizenz von vor 2.128.0). Nur mit dem Lizenzschlüssel; der
     * Code erscheint nie in der Antwort. Gespeichert wird er nur, wenn die Mail verschickt wurde. Höchstens 3 Anforderungen je Lizenz und Tag.
     */
    private function adminSend(): array
    {
        $this->s->requireMethod('POST'); $this->s->validateOrigin();
        $this->s->rateLimit('lic_admsend', 5);
        $this->s->rateLimit('lic_admsend_day', 10, 86400);
        $b = $this->s->jsonBody(self::MAX_BODY);
        $lic = $this->svc->byKey(Support::str($b, 'key'));
        if (!$lic) throw new ApiException('unknown_key', 404);
        if (LicenseService::adminSet($lic) === null) throw new ApiException('update_required', 503);
        if (!FormApi::validEmail((string) ($lic['billing']['email'] ?? ''))) throw new ApiException('no_email', 409);
        if ($this->svc->adminRequestsToday((int) $lic['seq']) >= 3) throw new ApiException('rate_limited', 429, ['Retry-After' => '3600']);
        $r = $this->svc->reissueAdmin((int) $lic['seq'], 'customer', 'self', true);
        if (!$r || !$r['stored']) throw new ApiException('mail_unavailable', 503);
        return [200, ['ok' => true, 'sent' => true]];
    }

    /** Frist des 14-Tage-Widerrufs (Sekunden) oder 0 (nicht berechtigt/nicht verfügbar) */
    private function wdUntil(array $lic): int
    {
        try { $e = $this->withdrawal()->eligibility($lic); return $e['ok'] ? (int) $e['until'] : 0; }
        catch (\Throwable) { return 0; }
    }

    private function withdrawal(): Withdrawal { return new Withdrawal($this->db, $this->svc, $this->options, $this->mailer); }

    /**
     * Seit 2.136.0: Stand des 14-Tage-Widerrufs (Berechtigung, Frist, Betrag, bereits erfolgt/in Prüfung). Nur mit Verwaltungscode (wie Kündigung und Belege);
     * ohne Zahlungs- oder Personendaten in der Antwort. BACKWARD COMPATIBILITY: neue Aktion; fehlt die Tabelle (Datenbank-Update), meldet sie available=false.
     */
    private function withdrawInfo(): array
    {
        $this->s->requireMethod('POST'); $this->s->validateOrigin();
        $this->s->rateLimit('lic_wd_info', 30);
        $b = $this->s->jsonBody(self::MAX_BODY);
        $lic = $this->svc->byKey(Support::str($b, 'key'));
        if (!$lic) throw new ApiException('unknown_key', 404);
        self::admin($lic, $b);
        return [200, ['ok' => true] + $this->withdrawal()->publicState($lic)];
    }

    /**
     * Seit 2.136.0: Widerruf erklären. Pflicht: Verwaltungscode, Häkchen «Privatkunde» (consumer) und Bestätigung der Folgen (accept). Der Server prüft Berechtigung,
     * Frist und früheren Widerruf selbst; der Browser entscheidet nichts. Antwort: result = refunded | manual | review.
     */
    private function withdraw(): array
    {
        $this->s->requireMethod('POST'); $this->s->validateOrigin();
        $this->s->rateLimit('lic_wd', 5);
        $this->s->rateLimit('lic_wd_day', 15, 86400);
        $b = $this->s->jsonBody(self::MAX_BODY);
        $lic = $this->svc->byKey(Support::str($b, 'key'));
        if (!$lic) throw new ApiException('unknown_key', 404);
        self::admin($lic, $b);
        if (($b['consumer'] ?? null) !== true) throw new ApiException('consumer_required');
        if (($b['accept'] ?? null) !== true) throw new ApiException('accept_required');
        $r = $this->withdrawal()->request($lic, (string) ($lic['lang'] ?? 'de'));
        return [200, ['ok' => true, 'result' => $r['result'], 'amount' => $r['amount'], 'number' => $r['number']]];
    }

    /** Preisauskunft für die Erweiterung (Schlüssel im Body, nie in der Adresse) */
    private function seatsQuote(): array
    {
        $this->s->requireMethod('POST'); $this->s->validateOrigin();
        $this->s->rateLimit('lic_seats_q', self::RATE_CHECK);
        [$lic, $seats] = $this->extendableLicense($this->s->jsonBody(self::MAX_BODY));
        $q = $this->svc->seatsQuote($lic, $seats);
        if ($q === null) throw new ApiException('bad_seats');
        return [200, ['ok' => true] + $q];
    }

    private function seatsOrder(): array
    {
        $this->s->requireMethod('POST'); $this->s->validateOrigin();
        $this->s->rateLimit('lic_seats', self::RATE_ORDER);
        $this->s->rateLimit('lic_seats_day', self::RATE_ORDER_DAY, 86400);
        $b = $this->s->jsonBody(self::MAX_BODY);
        if (($b['accept'] ?? false) !== true) throw new ApiException('accept_required');
        if (($b['terms'] ?? false) !== true) throw new ApiException('terms_required'); // seit 2.135.6: AGB (serverseitig erzwungen)
        [$lic, $seats] = $this->extendableLicense($b);
        self::admin($lic, $b); // seit 2.128.0
        $o = $this->svc->createSeatsOrder($lic, $seats, true);
        $prov = Payments::provider((string) ($this->options['provider'] ?? 'invoice'), $this->options);
        $online = $prov !== null && $prov->id() === 'payrexx';
        return [201, [
            'ok' => true, 'number' => $o['number'], 'amount' => $o['amount'], 'due' => $o['due_at'], 'seats' => $seats,
            'mailSent' => (int) ($this->db->one('SELECT mail_sent FROM ' . $this->db->t('orders') . ' WHERE seq = ?', [$o['seq']])['mail_sent'] ?? 0) === 1,
        ] + ($this->svc->qrOff() ? [] : ['invoiceUrl' => $this->svc->invoiceUrl($o, (string) $o['token'])])
          + ($online ? ['payUrl' => $this->svc->payUrl($o, (string) $o['token'])] : [])];
    }

    private function invoice(): array
    {
        $this->s->requireMethod('GET');
        $this->s->rateLimit('lic_inv', 30);
        $n = (string) ($this->req->query['n'] ?? ''); $t = (string) ($this->req->query['t'] ?? '');
        if (preg_match('/\A[0-9]{4}-[0-9]{4,6}\z/D', $n) !== 1) throw new ApiException('not_found', 404);
        $o = $this->svc->orderByNumber($n);
        if (!$o || !$this->svc->tokenOk($o, $t)) throw new ApiException('not_found', 404);
        $this->raw = ['type' => 'application/pdf', 'body' => $this->svc->invoicePdf($o), 'name' => 'Rechnung-' . $o['number'] . '.pdf'];
        return [200, null];
    }

    private function check(): array
    {
        $this->s->requireMethod('POST'); $this->s->validateOrigin();
        $this->s->rateLimit('lic_check', self::RATE_CHECK);
        $b = $this->s->jsonBody(self::MAX_BODY);
        $lic = $this->svc->byKey(Support::str($b, 'key'));
        if (!$lic) throw new ApiException('unknown_key', 404);
        $out = $this->publicLicense($lic);
        // Seit 2.128.0: optional den Verwaltungscode prüfen (z. B. vor dem Speichern im Konto); nur ja/nein
        $ac = Support::str($b, 'adminCode');
        if ($ac !== '') $out['adminOk'] = LicenseService::adminOk($lic, $ac);
        return [200, $out];
    }

    /** Seit 2.89.12: Bestellungen der Lizenz (Schlüssel im Body, nie in der Adresse). Keine Rechnungsadresse in der Antwort. */
    private function billing(): array
    {
        $this->s->requireMethod('POST'); $this->s->validateOrigin();
        $this->s->rateLimit('lic_bill', 30);
        $b = $this->s->jsonBody(self::MAX_BODY);
        $lic = $this->svc->byKey(Support::str($b, 'key'));
        if (!$lic) throw new ApiException('unknown_key', 404);
        self::admin($lic, $b); // seit 2.128.0: Belege enthalten Name und Adresse des Käufers
        $orders = $this->svc->ordersOfLicense((int) $lic['seq']);
        if (!empty($lic['billing']['manual'])) { // seit 2.89.17: kostenlos ausgestellte Lizenz → Lizenzbeleg (Betrag 0), ohne Rechnung
            $m = $this->svc->manualOrder($lic);
            $orders[] = ['number' => $m['number'], 'type' => 'manual', 'plan' => $m['plan'], 'period' => 'year', 'seats' => $m['seats'], 'amount' => 0, 'created' => $m['created_at'], 'paid' => $m['paid_at'],
                'from' => $m['period_from'], 'to' => $m['period_to'], 'unlimited' => LicenseService::isUnlimited((int) $m['period_to']), 'status' => 'free', 'provider' => 'manual', 'receipt' => true, 'invoice' => false];
        }
        return [200, ['ok' => true, 'orders' => $orders]];
    }

    /** Seit 2.89.12: Rechnung oder Quittung als PDF; nur für Bestellungen der eigenen Lizenz (Schlüssel im Body). */
    private function doc(): array
    {
        $this->s->requireMethod('POST'); $this->s->validateOrigin();
        $this->s->rateLimit('lic_doc', 30);
        $b = $this->s->jsonBody(self::MAX_BODY);
        $lic = $this->svc->byKey(Support::str($b, 'key'));
        if (!$lic) throw new ApiException('unknown_key', 404);
        self::admin($lic, $b); // seit 2.128.0
        $n = Support::str($b, 'n'); $kind = Support::str($b, 'kind');
        if ($kind === 'receipt' && !empty($lic['billing']['manual']) && $n === LicenseService::manualNumber((int) $lic['seq'])) { // seit 2.89.17: Lizenzbeleg einer kostenlos ausgestellten Lizenz
            $this->raw = ['type' => 'application/pdf', 'body' => $this->svc->manualReceiptPdf($lic), 'name' => 'Lizenzbeleg-' . $n . '.pdf'];
            return [200, null];
        }
        if (preg_match('/\A[0-9]{4}-[0-9]{4,6}\z/D', $n) !== 1 || !\in_array($kind, ['invoice', 'receipt'], true)) throw new ApiException('bad_request');
        $o = $this->svc->orderByNumber($n);
        if (!$o || (int) $o['license_seq'] !== (int) $lic['seq'] || $o['status'] === 'cancelled') throw new ApiException('not_found', 404);
        if ($kind === 'receipt') {
            $pdf = $this->svc->receiptPdf($o);
            if ($pdf === null) throw new ApiException('not_paid', 409);
            $this->raw = ['type' => 'application/pdf', 'body' => $pdf, 'name' => 'Quittung-' . $o['number'] . '.pdf'];
        } else {
            $this->raw = ['type' => 'application/pdf', 'body' => $this->svc->invoicePdf($o), 'name' => 'Rechnung-' . $o['number'] . '.pdf'];
        }
        return [200, null];
    }

    private function autoRenew(): array
    {
        $this->s->requireMethod('POST'); $this->s->validateOrigin();
        $this->s->rateLimit('lic_check', self::RATE_CHECK);
        $b = $this->s->jsonBody(self::MAX_BODY);
        $lic = $this->svc->byKey(Support::str($b, 'key'));
        if (!$lic) throw new ApiException('unknown_key', 404);
        if (!\is_bool($b['on'] ?? null)) throw new ApiException('bad_request');
        if (!empty($lic['billing']['manual'])) throw new ApiException('bad_request'); // 2.42.0: manuell ausgestellte Lizenzen werden nie abgerechnet
        self::admin($lic, $b); // seit 2.128.0
        if ($b['on'] === false) $this->settlePayments($lic); // seit 2.118.1: vor dem Stornieren der Verlängerungsrechnung bei Payrexx nachfragen
        $this->svc->setAutoRenew($lic['seq'], $b['on']);
        $lic = $this->svc->byKey(Support::str($b, 'key'));
        return [200, $this->publicLicense($lic)];
    }

    /**
     * Seit 2.118.0: Abrechnungsrhythmus (jährlich/monatlich) ab der nächsten Verlängerung wechseln oder den Wechsel zurücknehmen.
     * Schlüssel nur im Body. Monatsabo nur mit Online-Zahlung und nicht mit Vereinsrabatt (wie bei der Bestellung, seit 2.50.0/2.60.0).
     * BACKWARD COMPATIBILITY: neue Aktion; bestehende Aktionen und Felder unverändert.
     */
    private function period(): array
    {
        $this->s->requireMethod('POST'); $this->s->validateOrigin();
        $this->s->rateLimit('lic_period', 20);
        $b = $this->s->jsonBody(self::MAX_BODY);
        $lic = $this->svc->byKey(Support::str($b, 'key'));
        if (!$lic) throw new ApiException('unknown_key', 404);
        self::admin($lic, $b); // seit 2.128.0
        $period = Support::str($b, 'period');
        if (!\in_array($period, Pricing::PERIODS, true)) throw new ApiException('bad_period');
        if ($period === 'month' && $period !== (string) $lic['period'] && !$this->monthOk($lic)) throw new ApiException('month_unavailable', 409);
        if ($this->settlePayments($lic)) $lic = (array) $this->svc->byKey(Support::str($b, 'key')); // seit 2.118.1: Zahlung eben verbucht → Lizenz neu lesen
        $this->svc->setNextPeriod($lic, $period);
        return [200, $this->publicLicense((array) $this->svc->byKey(Support::str($b, 'key')))];
    }

    /**
     * Seit 2.118.1: Vor Rhythmuswechsel und Kündigung laufende Online-Zahlungen zur offenen Verlängerungsrechnung bei Payrexx klären
     * (LicenseService::settleRenewalPayments). Läuft noch eine Zahlung oder ist Payrexx nicht erreichbar: 409 «payment_pending», nichts wird geändert.
     * @return bool true, wenn eben eine Zahlung verbucht wurde (Lizenz wurde verlängert)
     */
    private function settlePayments(array $lic): bool
    {
        $px = $this->online() ? Payments::provider('payrexx', $this->options) : null;
        $r = $this->svc->settleRenewalPayments((int) $lic['seq'], $px instanceof PayrexxPayment ? $px : null);
        if ($r === 'pending') throw new ApiException('payment_pending', 409);
        return $r === 'paid';
    }

    /**
     * Seit 2.119.0: Zahlungslink für die offene Verlängerungsrechnung der eigenen Lizenz (Schlüssel im Body). Beim Bezahlen wird das Zahlungsmittel
     * bei Payrexx gespeichert; danach verlängert sich die Lizenz automatisch. 409 «nothing_open», wenn keine Rechnung offen ist oder gerade belastet wird.
     */
    private function renewPay(): array
    {
        $this->s->requireMethod('POST'); $this->s->validateOrigin();
        $this->s->rateLimit('lic_renew_pay', 20);
        $b = $this->s->jsonBody(self::MAX_BODY);
        $lic = $this->svc->byKey(Support::str($b, 'key'));
        if (!$lic) throw new ApiException('unknown_key', 404);
        self::admin($lic, $b); // seit 2.128.0: der Zahlungslink öffnet auch die Rechnung (mit Adresse)
        if (!$this->online()) throw new ApiException('pay_unavailable', 503);
        $url = $this->svc->renewPayUrl((int) $lic['seq']);
        if ($url === null) throw new ApiException('nothing_open', 409);
        return [200, ['ok' => true, 'payUrl' => $url]];
    }

    /** Seit 2.118.0: Ist ein Monatsabo für diese Lizenz möglich? (Online-Zahlung aktiv, kein Vereinsrabatt, Monatspreis berechenbar) */
    private function monthOk(array $lic): bool
    {
        $club = (($lic['billing']['club'] ?? false) === true);
        return $this->online() && !$club && $this->svc->pricing()->amount((string) $lic['plan'], (int) $lic['seats'], 'month', false) !== null;
    }

    // ---------------------------------------------------------------- Team-Bereich (seit 2.33.0, additiv)
    private function team(): TeamStore { return new TeamStore($this->db, $this->svc); }

    private function teamBody(string $bucket, int $rate): array
    {
        $this->s->requireMethod('POST'); $this->s->validateOrigin();
        $this->s->rateLimit($bucket, $rate);
        return $this->s->jsonBody(TeamStore::MAX_BODY);
    }

    private function teamCreate(): array
    {
        $b = $this->teamBody('team_create', 10);
        $r = $this->team()->create(Support::str($b, 'key'), Support::str($b, 'token'), Support::str($b, 'vault'), ($b['replace'] ?? false) === true, Support::str($b, 'adminCode'));
        return [201, ['ok' => true, 'id' => $r['id']]];
    }

    private function teamGet(): array
    {
        $b = $this->teamBody('team_get', 120);
        return [200, $this->team()->get(Support::str($b, 'id'), Support::str($b, 'token'))];
    }

    private function teamSave(): array
    {
        $b = $this->teamBody('team_save', 60);
        $rev = $b['rev'] ?? null;
        if (!\is_int($rev) || $rev < 1) throw new ApiException('bad_request');
        return [200, ['ok' => true] + $this->team()->save(Support::str($b, 'id'), Support::str($b, 'token'), Support::str($b, 'vault'), $rev)];
    }

    private function teamDelete(): array
    {
        $b = $this->teamBody('team_delete', 20);
        $this->team()->delete(Support::str($b, 'id'), Support::str($b, 'token'));
        return [200, ['ok' => true]];
    }

    /** Zahlungsbestätigung eines Online-Anbieters (seit 2.60.0: Payrexx; ohne eingerichteten Anbieter → 404) */
    public const RATE_WEBHOOK_ALL = 300; // seit 2.100.0: Rückfragen beim Zahlungsanbieter je Minute (alle Quellen zusammen)
    private function webhook(): array
    {
        // SECURITY: Ein Anbieter MUSS in handleWebhook() die Echtheit der Meldung prüfen (Signatur und/oder Rückfrage beim Anbieter)
        // und bei Fehler null liefern – sonst könnte jeder Bestellungen als bezahlt markieren. PayrexxPayment tut beides.
        $p = Payments::provider((string) ($this->req->query['provider'] ?? ''), $this->options);
        if (!$p || !\in_array($p->id(), Payments::webhookProviders(), true)) throw new ApiException('unknown_action', 404);
        // Bremse gegen Dauerbeschuss (jede gültig aussehende Meldung löst eine Rückfrage bei Payrexx aus, deren API ein Abfragelimit hat)
        $this->s->rateLimit('lic_webhook', 120);
        // Seit 2.100.0 (SICHERHEIT): Rückfrage beim Anbieter nur für existierende Bestellnummern und mit globalem Budget
        // (verteilte Quellen können sonst das API-Kontingent beim Anbieter aufbrauchen). Über dem Budget: 429 – der Anbieter wiederholt später.
        $r = $p instanceof PayrexxPayment
            ? $p->handleWebhook($this->req, function (string $number): bool {
                if (!$this->svc->orderByNumber($number)) return false;
                $this->s->rateLimit('lic_webhook_all', self::RATE_WEBHOOK_ALL, 60, 'payrexx-verify');
                return true;
            })
            : $p->handleWebhook($this->req);
        if ($r === null) throw new ApiException('rejected', 400);
        // Seit 2.119.0: Zahlungsmittel gespeichert (Tokenisierung) → Rechnung sofort belasten bzw. Vereinsbestellung zur Freigabe
        if (($r['authorized'] ?? false) === true) {
            $o = $this->svc->orderByNumber($r['order']);
            if (!$o) throw new ApiException('not_found', 404);
            $this->svc->onAuthorized((int) $o['seq'], (string) $r['ref'], 'webhook:' . $p->id());
            return [200, ['ok' => true]];
        }
        // Seit 2.88.0: Reservation einer Vereinsbestellung (Betrag reserviert, nicht belastet) → Bestellung wartet auf Freigabe
        if (($r['reserved'] ?? false) === true) {
            $o = $this->svc->orderByNumber($r['order']);
            if (!$o) throw new ApiException('not_found', 404);
            if ((isset($r['amount']) && (int) $r['amount'] !== (int) $o['amount']) || (isset($r['currency']) && strtoupper((string) $r['currency']) !== 'CHF')) {
                $this->svc->log((int) $o['license_seq'], (int) $o['seq'], 'pay_mismatch', 'webhook:' . $p->id(), ['number' => $o['number'], 'ref' => substr($r['ref'], 0, 100), 'received' => $r['amount'] ?? null, 'currency' => $r['currency'] ?? null, 'due' => $o['amount'], 'reserved' => true]);
                throw new ApiException('rejected', 400);
            }
            $this->svc->markReserved((int) $o['seq'], (string) $r['ref'], 'webhook:' . $p->id());
            return [200, ['ok' => true]];
        }
        if (($r['paid'] ?? true) !== true) return [200, ['ok' => true, 'ignored' => true]]; // gültig, aber keine bestätigte Zahlung für uns
        $o = $this->svc->orderByNumber($r['order']);
        if (!$o) throw new ApiException('not_found', 404);
        // Betrag/Währung müssen zur Bestellung passen (BACKWARD COMPATIBILITY: Anbieter ohne diese Angaben werden nicht geprüft).
        // Bei Abweichung wird nichts freigeschaltet, aber im Journal festgehalten – das Geld ist ja beim Anbieter eingegangen.
        if ((isset($r['amount']) && (int) $r['amount'] !== (int) $o['amount']) || (isset($r['currency']) && strtoupper((string) $r['currency']) !== 'CHF')) {
            $this->svc->log((int) $o['license_seq'], (int) $o['seq'], 'pay_mismatch', 'webhook:' . $p->id(), ['number' => $o['number'], 'ref' => substr($r['ref'], 0, 100), 'received' => $r['amount'] ?? null, 'currency' => $r['currency'] ?? null, 'due' => $o['amount']]);
            throw new ApiException('rejected', 400);
        }
        if (!$this->svc->markPaid($o['seq'], $p->id(), $r['ref'], null, 'webhook:' . $p->id())) {
            // Doppelte Meldung derselben Zahlung ist normal (still quittieren). Eine zweite, andere Zahlung auf dieselbe Bestellung
            // oder eine Zahlung auf eine nicht mehr offene Bestellung muss dagegen sichtbar werden (Rückerstattung prüfen).
            $cur = $this->svc->orderByNumber($r['order']);
            // 2.88.0: Vereinsbestellung im Zustand «review» ist beabsichtigt geparkt (bereits protokolliert), kein zusätzlicher Eintrag
            if ($cur && !($cur['status'] === 'paid' && (string) $cur['provider_ref'] === substr($r['ref'], 0, 100)) && !($cur['status'] === 'review' && LicenseService::needsReview($cur))) {
                $this->svc->log((int) $cur['license_seq'], (int) $cur['seq'], $cur['status'] === 'paid' ? 'pay_duplicate' : 'pay_ignored', 'webhook:' . $p->id(), ['number' => $cur['number'], 'ref' => substr($r['ref'], 0, 100), 'status' => $cur['status']]);
            }
        }
        return [200, ['ok' => true]];
    }

    /** Öffentliche Sicht auf eine Lizenz (keine Rechnungsdaten) */
    private function publicLicense(array $lic): array
    {
        return [
            'plan' => $lic['plan'], 'seats' => $lic['seats'], 'period' => $lic['period'], 'state' => $this->svc->state($lic),
            'validUntil' => $lic['valid_until'], 'autoRenew' => $lic['auto_renew'] === 1,
            'unlimited' => LicenseService::isUnlimited((int) $lic['valid_until']), 'manual' => !empty($lic['billing']['manual']),
            // Seit 2.65.0: Konten erweiterbar? (ältere Seitenskripte ignorieren die Felder)
            'canExtend' => $this->svc->canExtend($lic), 'maxSeats' => Pricing::maxSeats((string) $lic['plan']),
            // Seit 2.128.0: Hat die Lizenz einen Verwaltungscode? (false = Lizenz von vor 2.128.0, Code muss angefordert werden; null = Datenbank-Update fehlt)
            'adminSet' => LicenseService::adminSet($lic),
            'canMail' => FormApi::validEmail((string) ($lic['billing']['email'] ?? '')),
            // Seit 2.136.0: Frist des 14-Tage-Widerrufs (Sekunden), 0 = nicht möglich. Nur ein Hinweis; ausgeführt wird der Widerruf nur mit Verwaltungscode («withdraw»).
            'wdUntil' => $this->wdUntil($lic),
        ] + $this->renewalInfo($lic);
    }

    /**
     * Seit 2.118.0: Angaben für «Mein Konto › Laufzeit und Verlängerung» (additiv; ältere Seitenskripte ignorieren sie). Keine Rechnungsdaten.
     * renewable: selbst verwaltbar · nextPeriod: Rhythmus der nächsten Verlängerung · amounts: Preis je Rhythmus (Rappen) · monthOk: Monatsabo möglich
     * openRenewal: offene Verlängerungsrechnung (Nummer, Betrag, Fälligkeit, Rhythmus)
     */
    private function renewalInfo(array $lic): array
    {
        $manual = !empty($lic['billing']['manual']);
        if ($manual) return ['renewable' => false];
        $club = (($lic['billing']['club'] ?? false) === true);
        $p = $this->svc->pricing(); $amounts = [];
        foreach (Pricing::PERIODS as $per) $amounts[$per] = $p->amount((string) $lic['plan'], (int) $lic['seats'], $per, $club);
        $or = $this->svc->openRenewal((int) $lic['seq']);
        return [
            'renewable' => $this->svc->renewable($lic) && \array_key_exists('next_period', $lic),
            'nextPeriod' => LicenseService::renewPeriod($lic), 'club' => $club, 'amounts' => $amounts, 'monthOk' => $this->monthOk($lic),
            'openRenewal' => $or ? ['number' => $or['number'], 'amount' => $or['amount'], 'due' => $or['due_at'], 'period' => $or['period'],
                // Seit 2.119.0: automatische Belastung (Zeitpunkt, Fehlversuche, läuft gerade)
                'chargeAt' => (int) ($or['next_try'] ?? 0), 'tries' => (int) ($or['tries'] ?? 0),
                'charging' => (string) ($or['charge_ref'] ?? '') !== '' || (int) ($or['charge_lock'] ?? 0) > time() - 86400] : null,
            // Seit 2.119.0: Zahlungsmittel bei Payrexx hinterlegt (nur ja/nein und Datum; keine Zahlungsdaten)
            'autoPay' => $this->svc->autoPay($lic), 'payTokenAt' => (int) ($lic['pay_token_at'] ?? 0), 'online' => $this->online(),
            'graceDays' => $this->svc->graceDays((string) $lic['period']),
        ];
    }
}
