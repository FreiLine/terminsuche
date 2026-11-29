<?php
/**
 * terminsuche – Lizenzen, Bestellungen und Rechnungen (Premium, seit 2.24.0).
 *
 * DATENSCHUTZ: Gespeichert werden nur Lizenz- und Rechnungsdaten (Name, Adresse, E-Mail für die Rechnung).
 * Es gibt keine Verbindung zu Umfragen, Antworten, Admin-Links oder Konten; der Server sieht weiterhin
 * keine Umfrageinhalte. Der Lizenzschlüssel wird nur als SHA-256-Hash gespeichert.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

final class LicenseService
{
    public const COUNTRIES = ['CH', 'LI', 'DE', 'AT', 'FR', 'IT'];

    /**
     * @param array{prices?:array,vatRate?:string,creditor?:array,payDays?:int,renewDays?:int,graceDays?:int,notify?:string,baseUrl?:string,provider?:string} $o
     */
    public function __construct(private Db $db, private array $o = [], private ?Mailer $mailer = null) {}

    public function pricing(): Pricing { return new Pricing((array) ($this->o['prices'] ?? [])); }

    /** Ist die Rechnungsstellung vollständig eingerichtet (IBAN, Adresse)? */
    public function ready(): bool
    {
        $c = (array) ($this->o['creditor'] ?? []);
        $addr = ($c['name'] ?? '') !== '' && ($c['street'] ?? '') !== '' && ($c['zip'] ?? '') !== '' && ($c['city'] ?? '') !== '';
        // Seit 2.75.0: «QR-Rechnung aktiv = Nein» → keine IBAN nötig, aber nur mit Online-Zahlung (Payrexx)
        if ($this->qrOff()) return ($this->o['provider'] ?? '') === 'payrexx' && $addr;
        return QrBill::validIban((string) ($c['iban'] ?? '')) && $addr;
    }

    /**
     * Seit 2.75.0: Ist die QR-Rechnung ausgeschaltet (nur Online-Zahlung)?
     * Seit 2.119.0 (Entscheid 22.11.2026): QR-Rechnungen sind vorerst KOMPLETT ausgeschaltet – die Option «QR-Rechnung aktiv» wird ignoriert.
     * Bezahlt wird nur über Payrexx (automatische Belastung). Der QR-Code bleibt ruhend im Paket und kann später wieder eingeschaltet werden.
     */
    public function qrOff(): bool { return true; }

    // ---------------------------------------------------------------- Automatische Belastung über Payrexx (seit 2.119.0)
    /** Belastungsversuche ab Ablauftag (Tage) – Entscheid 22.11.2026: Jahresabo am Ablauftag und nach 1, 3, 7 Tagen; Monatsabo am Ablauftag und nach 1 Tag */
    public const RETRY_DAYS = ['year' => [0, 1, 3, 7], 'month' => [0, 1]];
    /** Vorankündigung der automatischen Belastung (Tage vor Ablauf) */
    public const ANNOUNCE_DAYS = ['year' => 7, 'month' => 3];

    /** Kulanzfrist nach Ablauf (Tage) je Rhythmus der Lizenz – Entscheid 22.11.2026: Monatsabo 1 Tag, Jahresabo 1 Woche (Optionen graceMonth/graceYear) */
    public function graceDays(string $period): int
    {
        return $period === 'month' ? max(0, (int) ($this->o['graceMonth'] ?? 1)) : max(0, (int) ($this->o['graceYear'] ?? 7));
    }

    /** Ist die Online-Zahlung (Payrexx) eingerichtet? */
    public function online(): bool
    {
        return ($this->o['provider'] ?? 'invoice') === 'payrexx' && PayrexxPayment::configured((array) ($this->o['payrexx'] ?? []));
    }

    private function px(): ?PayrexxPayment
    {
        if (!$this->online()) return null;
        $p = Payments::provider('payrexx', $this->o);
        return $p instanceof PayrexxPayment ? $p : null;
    }

    /** Wird diese Lizenz automatisch belastet? (Zahlungsmittel bei Payrexx hinterlegt und Online-Zahlung aktiv) */
    public function autoPay(array $lic): bool
    {
        return preg_match('/\A[0-9]{1,15}\z/D', (string) ($lic['pay_token'] ?? '')) === 1 && $this->online();
    }

    /** Zahlungsmittel (Payrexx-Nummer der autorisierten Transaktion) bei der Lizenz hinterlegen. Keine Kartendaten. */
    public function saveToken(int $licSeq, string $txId, string $actor): void
    {
        if (preg_match('/\A[0-9]{1,15}\z/D', $txId) !== 1) return;
        try {
            $cur = $this->db->one('SELECT pay_token FROM ' . $this->db->t('licenses') . ' WHERE seq = ?', [$licSeq]);
            if ($cur && (string) $cur['pay_token'] === $txId) return;
            $this->db->exec('UPDATE ' . $this->db->t('licenses') . ' SET pay_token = ?, pay_token_at = ?, updated_at = ? WHERE seq = ?', [$txId, time(), time(), $licSeq]);
            $this->log($licSeq, null, 'token_saved', $actor !== '' ? $actor : 'system', ['tx' => $txId]);
        } catch (\Throwable $e) {
            error_log('terminsuche token: ' . $e->getMessage()); // Datenbank-Update 2.119.0 fehlt
        }
    }

    /**
     * Payrexx meldet: Zahlungsmittel gespeichert (autorisierte Transaktion, Rückkehr oder Webhook). Vereinsbestellung → wartet auf Freigabe
     * (nichts belastet). Sonst: Zahlungsmittel bei der Lizenz hinterlegen und den Rechnungsbetrag sofort belasten.
     * @return string Ergebnis von chargeOrder() bzw. 'review' | 'done' (Rechnung nicht mehr offen) | 'none'
     */
    public function onAuthorized(int $orderSeq, string $txId, string $actor): string
    {
        $o = $this->order($orderSeq);
        if (!$o || preg_match('/\A[0-9]{1,15}\z/D', $txId) !== 1) return 'none';
        if ($o['status'] !== 'open') return 'done';
        if (self::needsReview($o)) {
            $until = time() + $this->reviewDays() * 86400;
            $n = $this->db->exec('UPDATE ' . $this->db->t('orders') . " SET status = 'review', provider = 'payrexx', provider_ref = ?, due_at = ? WHERE seq = ? AND status = 'open'", ['tok:' . $txId, $until, $orderSeq]);
            if ($n < 1) return 'done';
            $this->log((int) $o['license_seq'], $orderSeq, 'club_authorized', $actor, ['number' => $o['number'], 'tx' => $txId, 'amount' => $o['amount'], 'club' => substr((string) ($o['billing']['clubName'] ?? ''), 0, 100), 'until' => $until]);
            $b = $o['billing'];
            $this->sendSimpleMail($o, 'clubwaittok', ['{club}' => (string) ($b['clubName'] ?? ''), '{amount}' => Pricing::fmt((int) $o['amount']), '{until}' => self::d($until)]);
            $this->notify('Vereinsbestellung ' . $o['number'] . ' wartet auf Freigabe: «' . (string) ($b['clubName'] ?? '') . '» (' . (string) ($b['clubProof'] ?? '') . '), CHF ' . Pricing::fmt((int) $o['amount'])
                . ' – Zahlungsmittel gespeichert, noch nichts belastet. Entscheiden bis ' . self::d($until) . ' im Backend unter Bestellungen > Prüfung.');
            return 'review';
        }
        $this->saveToken((int) $o['license_seq'], $txId, $actor);
        return $this->chargeOrder($o, $txId, $actor);
    }

    /**
     * Rechnung über das gespeicherte Zahlungsmittel belasten. Eine Sperre (charge_lock) verhindert, dass zwei Vorgänge gleichzeitig belasten.
     * @return string 'paid' | 'pending' (Payrexx noch nicht abgeschlossen) | 'failed' (abgelehnt) | 'unknown' (Ausgang unklar, 24 h gesperrt) | 'busy' | 'unavailable'
     */
    public function chargeOrder(array $order, string $token, string $actor, bool $reviewed = false): string
    {
        $px = $this->px();
        if ($px === null || preg_match('/\A[0-9]{1,15}\z/D', $token) !== 1) return 'unavailable';
        $t = $this->db->t('orders'); $now = time(); $seq = (int) $order['seq'];
        try { $n = $this->db->exec("UPDATE $t SET charge_lock = ? WHERE seq = ? AND status IN ('open', 'review') AND charge_ref = '' AND (charge_lock = 0 OR charge_lock < ?)", [$now, $seq, $now - 86400]); }
        catch (\Throwable $e) { error_log('terminsuche charge lock: ' . $e->getMessage()); return 'unavailable'; } // Datenbank-Update 2.119.0 fehlt
        if ($n < 1) return 'busy';
        $purpose = LicenseTexts::planName((string) $order['lang'], (string) $order['plan'], (string) $order['period']) . ' (' . $order['number'] . ')';
        try {
            $r = $px->charge((int) $token, (int) $order['amount'], (string) $order['number'], $purpose);
        } catch (\Throwable $e) {
            // Ausgang unklar (Netzwerk/Serverfehler): NICHT erneut belasten, bis die Sperre nach 24 h abläuft; Betreiber prüft im Payrexx-Dashboard.
            error_log('terminsuche payrexx charge: ' . $e->getMessage());
            $this->log((int) $order['license_seq'], $seq, 'charge_unknown', $actor, ['number' => $order['number'], 'error' => substr($e->getMessage(), 0, 150)]);
            $this->notify('Belastung ' . $order['number'] . ' (CHF ' . Pricing::fmt((int) $order['amount']) . '): Ausgang unklar (' . substr($e->getMessage(), 0, 120) . '). Bitte im Payrexx-Dashboard prüfen; ein neuer Versuch erfolgt frühestens in 24 Stunden.');
            return 'unknown';
        }
        if ($r['state'] === 'paid') {
            $this->markPaid($seq, 'payrexx', $r['tx'], null, $actor, '', null, $reviewed || $order['status'] === 'review');
            $this->db->exec("UPDATE $t SET charge_lock = 0, charge_ref = '' WHERE seq = ?", [$seq]);
            $this->log((int) $order['license_seq'], $seq, 'charge_ok', $actor, ['number' => $order['number'], 'tx' => $r['tx'], 'amount' => $order['amount']]);
            return 'paid';
        }
        if ($r['state'] === 'pending') {
            $this->db->exec("UPDATE $t SET charge_ref = ? WHERE seq = ?", ['tx:' . $r['tx'], $seq]);
            $this->log((int) $order['license_seq'], $seq, 'charge_pending', $actor, ['number' => $order['number'], 'tx' => $r['tx'], 'status' => $r['status']]);
            return 'pending';
        }
        $this->chargeFailed($order, $r['status'] !== '' ? $r['status'] : 'declined', $actor);
        return 'failed';
    }

    /** Laufende Belastung (charge_ref «tx:…») bei Payrexx nachfragen und abschliessen. @return string 'paid' | 'failed' | 'pending' */
    public function checkCharge(int $orderSeq): string
    {
        $o = $this->order($orderSeq); $px = $this->px();
        if (!$o || $px === null || !str_starts_with((string) $o['charge_ref'], 'tx:')) return 'pending';
        $tx = (int) substr((string) $o['charge_ref'], 3);
        try { $r = $px->chargeStatus($tx); } catch (\Throwable $e) { error_log('terminsuche payrexx charge check: ' . $e->getMessage()); return 'pending'; }
        $t = $this->db->t('orders');
        if ($r['state'] === 'paid') {
            $this->markPaid($orderSeq, 'payrexx', (string) $tx, null, 'check:payrexx', '', null, $o['status'] === 'review');
            $this->db->exec("UPDATE $t SET charge_lock = 0, charge_ref = '' WHERE seq = ?", [$orderSeq]);
            $this->log((int) $o['license_seq'], $orderSeq, 'charge_ok', 'check:payrexx', ['number' => $o['number'], 'tx' => (string) $tx, 'amount' => $o['amount']]);
            return 'paid';
        }
        if ($r['state'] === 'failed') { $this->chargeFailed($o, $r['status'], 'check:payrexx'); return 'failed'; }
        return 'pending';
    }

    /** Belastung abgelehnt: Sperre lösen, Versuch zählen, nächsten Versuch planen, Kundschaft (mit Zahlungslink) und Betreiber informieren. */
    private function chargeFailed(array $order, string $why, string $actor): void
    {
        $t = $this->db->t('orders'); $seq = (int) $order['seq'];
        $lic = $this->db->one('SELECT * FROM ' . $this->db->t('licenses') . ' WHERE seq = ?', [(int) $order['license_seq']]);
        $licPeriod = (string) ($lic['period'] ?? $order['period']);
        $days = self::RETRY_DAYS[$licPeriod === 'month' ? 'month' : 'year'];
        $tries = (int) ($order['tries'] ?? 0) + 1; $next = 0;
        if ($order['type'] === 'renewal' && $tries < \count($days)) $next = max(time() + 3600, (int) $order['period_from'] + $days[$tries] * 86400);
        $this->db->exec("UPDATE $t SET tries = ?, next_try = ?, charge_lock = 0, charge_ref = '' WHERE seq = ?", [$tries, $next, $seq]);
        $this->log((int) $order['license_seq'], $seq, 'charge_fail', $actor, ['number' => $order['number'], 'try' => $tries, 'next' => $next, 'status' => substr($why, 0, 30)]);
        if ($order['type'] === 'renewal' && $lic) {
            // Frischer Zahlungslink (nur der Hash wird gespeichert; ältere Links dieser Rechnung werden damit ungültig)
            $token = Support::randomId(16);
            $this->db->exec("UPDATE $t SET token_hash = ? WHERE seq = ?", [hash('sha256', $token), $seq]);
            $end = (int) $lic['valid_until'] + $this->graceDays($licPeriod) * 86400;
            $this->sendSimpleMail($order, $next > 0 ? 'chargefail' : 'chargefinal', ['{amount}' => Pricing::fmt((int) $order['amount']), '{next}' => $next > 0 ? self::d($next) : '', '{end}' => self::d($end), '{paylink}' => $this->payUrl($order, $token)]);
        }
        $this->notify('Automatische Belastung ' . $order['number'] . ' (CHF ' . Pricing::fmt((int) $order['amount']) . ') abgelehnt (' . substr($why, 0, 30) . '), Versuch ' . $tries . ($next > 0 ? ', nächster Versuch ' . self::d($next) : ', keine weiteren Versuche') . '.');
    }

    /**
     * Fällige automatische Belastungen ausführen (Verlängerungsrechnungen mit hinterlegtem Zahlungsmittel) und laufende Belastungen nachfragen.
     * Läuft über den Cron-Aufruf und den Knopf «Rechnungslauf» im Backend (nicht bei zufälligen API-Aufrufen).
     * @return array{paid:int,failed:int,pending:int}
     */
    public function chargeDue(?int $now = null, int $limit = 10): array
    {
        $now ??= time(); $res = ['paid' => 0, 'failed' => 0, 'pending' => 0];
        if ($this->px() === null) return $res;
        $o = $this->db->t('orders'); $l = $this->db->t('licenses');
        try {
            foreach ($this->db->all("SELECT seq FROM $o WHERE status IN ('open', 'review') AND charge_ref LIKE 'tx:%' LIMIT 20") as $r) {
                $st = $this->checkCharge((int) $r['seq']); if (isset($res[$st])) $res[$st]++;
            }
            $rows = $this->db->all("SELECT o.seq, l.pay_token FROM $o o JOIN $l l ON l.seq = o.license_seq WHERE o.type = 'renewal' AND o.status = 'open' AND o.next_try > 0 AND o.next_try <= ?"
                . " AND o.charge_ref = '' AND (o.charge_lock = 0 OR o.charge_lock < ?) AND l.pay_token <> '' AND l.auto_renew = 1 AND l.status = 'active' ORDER BY o.next_try LIMIT " . max(1, min(50, $limit)), [$now, $now - 86400]);
        } catch (\Throwable $e) { error_log('terminsuche charge due: ' . $e->getMessage()); return $res; } // Datenbank-Update 2.119.0 fehlt
        foreach ($rows as $r) {
            $ord = $this->order((int) $r['seq']); if (!$ord) continue;
            $st = $this->chargeOrder($ord, (string) $r['pay_token'], 'auto:payrexx');
            if ($st === 'paid' || $st === 'failed' || $st === 'pending') $res[$st]++;
        }
        return $res;
    }

    /** Seit 2.119.0: Zahlungslink für die offene Verlängerungsrechnung (Mein Konto «Jetzt bezahlen»). Erneuert den Link-Schlüssel. Null, wenn nichts offen ist. */
    public function renewPayUrl(int $licSeq): ?string
    {
        $or = $this->openRenewal($licSeq);
        if (!$or || !$this->online() || (string) ($or['charge_ref'] ?? '') !== '' || ((int) ($or['charge_lock'] ?? 0) > time() - 86400)) return null;
        $token = Support::randomId(16);
        $this->db->exec('UPDATE ' . $this->db->t('orders') . " SET token_hash = ? WHERE seq = ? AND status = 'open'", [hash('sha256', $token), (int) $or['seq']]);
        return $this->payUrl($or, $token);
    }

    // ---------------------------------------------------------------- Vereinsbestellung mit manueller Freigabe (seit 2.88.0)
    /** Standard-Frist (Tage) bis zur Entscheidung; die Reservation der Karte hält je nach Herausgeber nur ca. 7–30 Tage */
    public const REVIEW_DAYS = 7;

    /**
     * Braucht diese Bestellung die manuelle Freigabe? Nur die ERSTE Bestellung (Typ «new») mit Vereinsrabatt, die seit 2.88.0 mit Vereinsname und
     * Nachweis aufgegeben wurde («clubReview» in den Rechnungsdaten). BACKWARD COMPATIBILITY: Bestehende Vereinslizenzen (ohne «clubReview»),
     * Verlängerungen (Typ «renewal») und Erweiterungen (Typ «seats») sind nicht betroffen und laufen wie bisher.
     */
    public static function needsReview(array $order): bool
    {
        $b = $order['billing'] ?? [];
        if (\is_string($b)) $b = json_decode($b, true) ?: [];
        return ($order['type'] ?? '') === 'new' && ($b['club'] ?? false) === true && ($b['clubReview'] ?? false) === true;
    }

    private function reviewDays(): int { return max(1, min(28, (int) ($this->o['clubReviewDays'] ?? self::REVIEW_DAYS))); }

    /**
     * Zahlung ist als RESERVIERT bestätigt (Payrexx, geprüft): Bestellung wartet jetzt auf die Freigabe. Es wird nichts freigeschaltet und kein Schlüssel
     * herausgegeben. «due_at» ist ab jetzt die Frist für die Entscheidung. Nur aus dem Zustand «open»; doppelte Meldungen sind wirkungslos.
     */
    public function markReserved(int $orderSeq, string $txRef, string $actor = ''): bool
    {
        $mail = null;
        $ok = $this->db->transaction(function () use ($orderSeq, $txRef, $actor, &$mail) {
            $o = $this->db->t('orders');
            $r = $this->db->one("SELECT * FROM $o WHERE seq = ?" . $this->db->forUpdate(), [$orderSeq]);
            if (!$r || $r['status'] !== 'open') return false;
            $r = $this->hydrate($r);
            if (!self::needsReview($r) || preg_match('/\A[0-9]{1,15}\z/D', $txRef) !== 1) return false;
            $until = time() + $this->reviewDays() * 86400;
            $this->db->exec("UPDATE $o SET status = 'review', provider = 'payrexx', provider_ref = ?, due_at = ? WHERE seq = ? AND status = 'open'", ['rsv:' . $txRef, $until, $orderSeq]);
            $this->log((int) $r['license_seq'], $orderSeq, 'club_reserved', $actor !== '' ? $actor : 'system', [
                'number' => $r['number'], 'tx' => $txRef, 'amount' => $r['amount'], 'club' => substr((string) ($r['billing']['clubName'] ?? ''), 0, 100), 'until' => $until,
            ]);
            $mail = [$r, $until];
            return true;
        });
        if ($ok && $mail) {
            [$r, $until] = $mail;
            $b = $r['billing'];
            $this->sendSimpleMail($r, 'clubwait', ['{club}' => (string) ($b['clubName'] ?? ''), '{amount}' => Pricing::fmt((int) $r['amount']), '{until}' => self::d($until)]);
            $this->notify('Vereinsbestellung ' . $r['number'] . ' wartet auf Freigabe: «' . (string) ($b['clubName'] ?? '') . '» (' . (string) ($b['clubProof'] ?? '') . '), CHF ' . Pricing::fmt((int) $r['amount'])
                . ' reserviert, nicht belastet. Entscheiden bis ' . self::d($until) . ' im Backend unter Bestellungen > Prüfung.');
        }
        return $ok;
    }

    /**
     * Freigabe: belastet die Reservation bei Payrexx und schaltet danach die Lizenz frei (Quittung und Lizenzschlüssel per Mail).
     * Die Lizenz wird NUR freigeschaltet, wenn Payrexx die Belastung bestätigt hat.
     * @return array{ok:bool,code:string,detail?:string}
     */
    public function approveClub(int $orderSeq, string $actor): array
    {
        $o = $this->order($orderSeq);
        if (!$o || $o['status'] !== 'review' || !self::needsReview($o)) return ['ok' => false, 'code' => 'not_review'];
        // Seit 2.119.0: Zahlungsmittel gespeichert («tok:») → jetzt belasten; danach verlängert sich die Lizenz automatisch über dasselbe Zahlungsmittel
        if (preg_match('/\Atok:([0-9]{1,15})\z/D', (string) $o['provider_ref'], $tm) === 1) {
            $st = $this->chargeOrder($o, $tm[1], $actor !== '' ? $actor : 'system', true);
            if ($st === 'paid') {
                $this->saveToken((int) $o['license_seq'], $tm[1], $actor);
                $this->log((int) $o['license_seq'], $orderSeq, 'club_approved', $actor !== '' ? $actor : 'system', ['number' => $o['number'], 'tx' => $tm[1], 'charge' => 'token', 'club' => substr((string) ($o['billing']['clubName'] ?? ''), 0, 100)]);
                return ['ok' => true, 'code' => 'approved'];
            }
            return ['ok' => false, 'code' => $st === 'pending' ? 'charge_pending' : ($st === 'failed' ? 'charge_failed' : 'charge_unknown')];
        }
        $px = Payments::provider('payrexx', $this->o);
        $ref = (string) $o['provider_ref'];
        if (!($px instanceof PayrexxPayment) || preg_match('/\A(?:rsv|chg):([0-9]{1,15})\z/D', $ref, $m) !== 1) return ['ok' => false, 'code' => 'no_payment'];
        try {
            // Der tatsächliche Zustand bei Payrexx entscheidet (reserviert → belasten; schon belastet → nicht nochmals)
            $how = $px->capture((int) $m[1], (int) $o['amount'], (string) $o['number']);
        } catch (\Throwable $e) {
            error_log('terminsuche club capture: ' . $e->getMessage());
            $this->log((int) $o['license_seq'], $orderSeq, 'club_charge_fail', $actor !== '' ? $actor : 'system', ['number' => $o['number'], 'error' => substr($e->getMessage(), 0, 150)]);
            return ['ok' => false, 'code' => 'charge_failed', 'detail' => substr($e->getMessage(), 0, 150)];
        }
        $this->log((int) $o['license_seq'], $orderSeq, 'club_approved', $actor !== '' ? $actor : 'system', ['number' => $o['number'], 'tx' => $m[1], 'charge' => $how, 'club' => substr((string) ($o['billing']['clubName'] ?? ''), 0, 100)]);
        $paid = $this->markPaid($orderSeq, 'payrexx', $m[1], null, $actor, 'Vereinsfreigabe', null, true);
        return $paid ? ['ok' => true, 'code' => 'approved'] : ['ok' => false, 'code' => 'mark_failed'];
    }

    /**
     * Vorschlag für die Mail an die Kundschaft (Ablehnung, Verfall) in deren Sprache, Platzhalter bereits ersetzt. Das Backend zeigt den Text zum Anpassen.
     * @return array{0:string,1:string} Betreff, Text
     */
    public function clubMailDraft(array $order, string $kind): array
    {
        // Seit 2.119.0: Vereinsbestellung mit gespeichertem Zahlungsmittel («tok:») – Texte ohne Reservation
        if (str_starts_with((string) ($order['provider_ref'] ?? ''), 'tok:') && \in_array($kind, ['clubno', 'clubexp'], true)) $kind .= 'tok';
        [$subj, $body] = LicenseTexts::mail((string) $order['lang'], $kind);
        $b = (array) $order['billing'];
        $rep = ['{n}' => $order['number'], '{name}' => (string) (($b['name'] ?? '') ?: ($b['company'] ?? '')), '{plan}' => LicenseTexts::planName((string) $order['lang'], $order['plan'], $order['period']),
            '{club}' => (string) ($b['clubName'] ?? ''), '{amount}' => Pricing::fmt((int) $order['amount']), '{contact}' => (string) (($this->o['contactMail'] ?? '') ?: 'kontakt@terminsuche.ch')];
        return [strtr($subj, $rep), strtr($body, $rep)];
    }

    /**
     * Ablehnung: Reservation aufheben (best effort), Bestellung auf «rejected», Journal, optional Mail (Betreff/Text frei anpassbar).
     * @return array{ok:bool,code:string,released:?bool,charged:bool,mailed:bool}
     */
    public function rejectClub(int $orderSeq, string $actor, string $reason, bool $mail, string $subject = '', string $body = ''): array
    {
        $o = $this->order($orderSeq);
        if (!$o || $o['status'] !== 'review' || !self::needsReview($o)) return ['ok' => false, 'code' => 'not_review', 'released' => null, 'charged' => false, 'mailed' => false];
        $ref = (string) $o['provider_ref']; $released = null; $charged = false;
        if (preg_match('/\A(?:rsv|chg):([0-9]{1,15})\z/D', $ref, $m) === 1) {
            $px = Payments::provider('payrexx', $this->o);
            if (str_starts_with($ref, 'chg:')) $charged = true; // schon belastet (Zahlung ohne Reservation): Rückerstattung bei Payrexx nötig
            elseif ($px instanceof PayrexxPayment) $released = $px->release((int) $m[1]);
        }
        $n = $this->db->exec('UPDATE ' . $this->db->t('orders') . " SET status = 'rejected' WHERE seq = ? AND status = 'review'", [$orderSeq]);
        if ($n < 1) return ['ok' => false, 'code' => 'not_review', 'released' => $released, 'charged' => $charged, 'mailed' => false];
        $this->log((int) $o['license_seq'], $orderSeq, 'club_rejected', $actor !== '' ? $actor : 'system', ['number' => $o['number'], 'note' => substr($reason, 0, 200), 'released' => $released, 'charged' => $charged, 'mail' => $mail]);
        $mailed = false; $to = (string) (((array) $o['billing'])['email'] ?? '');
        if ($mail && $this->mailer && $to !== '') {
            $subject = trim(preg_replace('/[\r\n]+/', ' ', $subject) ?? ''); $body = trim(str_replace("\r", '', $body));
            if ($subject === '' || $body === '') [$subject, $body] = $this->clubMailDraft($o, 'clubno');
            $mailed = $this->deliver($to, mb_substr($subject, 0, 200), mb_substr($body, 0, 4000), (string) $o['lang'], 'clubno');
        }
        return ['ok' => true, 'code' => 'rejected', 'released' => $released, 'charged' => $charged, 'mailed' => $mailed];
    }

    /** Verfall: Vereinsbestellungen, die bis zur Frist nicht entschieden wurden, werden geschlossen (Reservation aufheben, Mail an die Kundschaft). */
    public function expireReviews(?int $now = null): int
    {
        $now ??= time(); $n = 0;
        $o = $this->db->t('orders');
        foreach ($this->db->all("SELECT seq FROM $o WHERE status = 'review' AND due_at < ? LIMIT 20", [$now]) as $row) {
            $r = $this->order((int) $row['seq']);
            if (!$r || !self::needsReview($r)) continue;
            $ref = (string) $r['provider_ref']; $released = null;
            if (str_starts_with($ref, 'rsv:')) { $px = Payments::provider('payrexx', $this->o); if ($px instanceof PayrexxPayment) $released = $px->release((int) substr($ref, 4)); }
            if (str_starts_with($ref, 'chg:')) continue; // schon belastet: nie automatisch schliessen, bleibt zur Entscheidung im Backend
            if ($this->db->exec("UPDATE $o SET status = 'expired' WHERE seq = ? AND status = 'review'", [(int) $r['seq']]) < 1) continue;
            $this->log((int) $r['license_seq'], (int) $r['seq'], 'club_expired', 'system', ['number' => $r['number'], 'released' => $released]);
            [$subj, $body] = $this->clubMailDraft($r, 'clubexp');
            $to = (string) ($r['billing']['email'] ?? '');
            if ($this->mailer && $to !== '') $this->deliver($to, $subj, $body, (string) $r['lang'], 'clubexp');
            $this->notify('Vereinsbestellung ' . $r['number'] . ' ist verfallen (nicht rechtzeitig entschieden)' . ($released === false ? '; Reservation bitte im Payrexx-Dashboard prüfen/freigeben.' : '.'));
            $n++;
        }
        return $n;
    }

    // ---------------------------------------------------------------- Schlüssel
    public static function newKey(): string
    {
        $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // ohne I, O, 0, 1
        $bytes = random_bytes(20); $k = '';
        for ($i = 0; $i < 20; $i++) $k .= $alphabet[\ord($bytes[$i]) & 31];
        return $k;
    }
    /**
     * Seit 2.76.0 (Online-Zahlung): Der Lizenzschlüssel einer Payrexx-Bestellung wird NICHT zufällig gespeichert, sondern aus einem geheimen Server-Schlüssel
     * abgeleitet (HMAC über Lizenz-Nr. und Erstellzeit). So kennt der Server ihn nach der Zahlung wieder, ohne ihn im Klartext zu speichern, und gibt ihn
     * erst nach bestätigter Zahlung heraus (Anzeige und Mail). Gespeichert wird weiterhin nur der Hash. BACKWARD COMPATIBILITY: bestehende Lizenzen
     * (Zufallsschlüssel) bleiben unverändert; deferredKey() liefert für sie null.
     */
    private function derivSecret(): string
    {
        $m = $this->db->t('meta');
        $r = $this->db->one("SELECT v FROM $m WHERE k = ?", ['lickey']);
        if ($r) return (string) $r['v'];
        try { $this->db->exec("INSERT INTO $m (k, v) VALUES (?, ?)", ['lickey', rtrim(strtr(base64_encode(random_bytes(32)), '+/', '-_'), '=')]); }
        catch (\Throwable) { /* gleichzeitig angelegt */ }
        return (string) $this->db->one("SELECT v FROM $m WHERE k = ?", ['lickey'])['v'];
    }

    /** Seit 2.136.0 (Widerruf-Register): geheimer Schlüssel zum Salzen der Hashes (aus dem Server-Geheimnis abgeleitet, getrennt je Zweck; nie ausgegeben) */
    public function hmacSecret(string $purpose): string { return hash_hmac('sha256', 'purpose|' . $purpose, $this->derivSecret()); }

    private function deriveKey(int $licSeq, int $createdAt): string
    {
        $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        $h = hash_hmac('sha256', 'lk|' . $licSeq . '|' . $createdAt, $this->derivSecret(), true);
        $k = '';
        for ($i = 0; $i < 20; $i++) $k .= $alphabet[\ord($h[$i]) & 31];
        return $k;
    }

    /** Schlüssel einer bezahlten Online-Bestellung (Typ «new»); sonst null. Gibt nur heraus, wenn die Bestellung bezahlt ist und der Hash zur Lizenz passt. */
    public function deferredKey(array $order): ?string
    {
        if (($order['status'] ?? '') !== 'paid' || ($order['type'] ?? '') !== 'new') return null;
        $l = $this->db->one('SELECT seq, key_hash, created_at FROM ' . $this->db->t('licenses') . ' WHERE seq = ?', [(int) $order['license_seq']]);
        if (!$l) return null;
        $k = $this->deriveKey((int) $l['seq'], (int) $l['created_at']);
        return hash_equals((string) $l['key_hash'], self::keyHash($k)) ? $k : null;
    }

    public static function formatKey(string $k): string { return implode('-', str_split($k, 5)); }
    public static function normKey(string $k): string { return strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $k) ?? ''); }
    public static function keyHash(string $k): string { return hash('sha256', 'terminsuche-license:' . self::normKey($k)); }

    // ---------------------------------------------------------------- Verwaltungscode (seit 2.128.0)
    /**
     * SICHERHEIT: Der Lizenzschlüssel wird bewusst weitergegeben (Team-Mitglieder brauchen ihn z. B. für die lange Aufbewahrung). Verwalten darf darum
     * nur, wer zusätzlich den Verwaltungscode kennt: Organisation anlegen, Team-Bereich ersetzen, Kündigung/Rhythmus, Konten nachbestellen, Belege und
     * Zahlungslink. Der Code hat 20 Zeichen aus 32 (100 Bit) und wird wie der Schlüssel nur als Hash gespeichert (eigener Präfix, damit Schlüssel und
     * Code nie denselben Hash ergeben). Anzeige in Vierergruppen (XXXX-XXXX-XXXX-XXXX-XXXX), damit er nicht mit dem Schlüssel verwechselt wird.
     * BACKWARD COMPATIBILITY: Lizenzen von vor 2.128.0 haben keinen Code (admin_hash leer); Verwaltungsaktionen sind dann gesperrt («admin_missing»),
     * bis der Code an die Rechnungsadresse gesendet wurde (Kunde selbst oder Backend). Fehlt die Spalte (Datenbank-Update fehlt), wird nichts freigegeben.
     */
    public static function newAdminCode(): string { return self::newKey(); }
    public static function formatAdmin(string $c): string { return implode('-', str_split(self::normKey($c), 4)); }
    public static function adminHash(string $c): string { return hash('sha256', 'terminsuche-license-admin:' . self::normKey($c)); }

    /** Abgeleiteter Verwaltungscode einer Online-Bestellung (wie deriveKey, eigener Zweck «ak»): wird erst nach bestätigter Zahlung herausgegeben. */
    private function deriveAdmin(int $licSeq, int $createdAt): string
    {
        $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        $h = hash_hmac('sha256', 'ak|' . $licSeq . '|' . $createdAt, $this->derivSecret(), true);
        $k = '';
        for ($i = 0; $i < 20; $i++) $k .= $alphabet[\ord($h[$i]) & 31];
        return $k;
    }

    /** Ist ein Verwaltungscode gesetzt? null = Spalte fehlt (Datenbank-Update 2.128.0 nicht gelaufen) */
    public static function adminSet(array $lic): ?bool
    {
        if (!\array_key_exists('admin_hash', $lic)) return null;
        return preg_match('/\A[0-9a-f]{64}\z/D', (string) $lic['admin_hash']) === 1;
    }

    /** Stimmt der Verwaltungscode? (Vergleich in konstanter Zeit; ohne gesetzten Code immer false) */
    public static function adminOk(array $lic, string $code): bool
    {
        if (self::adminSet($lic) !== true || preg_match('/\A[A-Z2-9]{20}\z/D', self::normKey($code)) !== 1) return false;
        return hash_equals((string) $lic['admin_hash'], self::adminHash($code));
    }

    /**
     * Verlangt den Verwaltungscode für eine Verwaltungsaktion. Fehler: 503 update_required (Spalte fehlt), 403 admin_missing (Lizenz hat noch keinen Code),
     * 403 admin_required (kein Code mitgesendet), 403 admin_is_key (Lizenzschlüssel statt Code eingegeben), 403 admin_invalid (falscher Code).
     */
    public static function requireAdmin(array $lic, string $code): void
    {
        $set = self::adminSet($lic);
        if ($set === null) throw new ApiException('update_required', 503);
        if ($set === false) throw new ApiException('admin_missing', 403);
        if (trim($code) === '') throw new ApiException('admin_required', 403);
        if (self::adminOk($lic, $code)) return;
        if (preg_match('/\A[A-Z2-9]{20}\z/D', self::normKey($code)) === 1 && hash_equals((string) ($lic['key_hash'] ?? ''), self::keyHash($code))) throw new ApiException('admin_is_key', 403);
        throw new ApiException('admin_invalid', 403);
    }

    /** Setzt den Hash des Verwaltungscodes (ohne Spalte: nur Log, die Lizenz bleibt ohne Code). @return bool gespeichert */
    private function storeAdmin(int $licSeq, string $code): bool
    {
        try {
            $this->db->exec('UPDATE ' . $this->db->t('licenses') . ' SET admin_hash = ?, updated_at = ? WHERE seq = ?', [self::adminHash($code), time(), $licSeq]);
            return true;
        } catch (\Throwable $e) {
            error_log('terminsuche admin code: ' . $e->getMessage()); // Datenbank-Update 2.128.0 fehlt
            return false;
        }
    }

    /** Verwaltungscode einer bezahlten Online-Bestellung (Typ «new»); sonst null. Nur solange der abgeleitete Code noch gilt (nicht neu ausgestellt). */
    public function deferredAdmin(array $order): ?string
    {
        if (($order['status'] ?? '') !== 'paid' || ($order['type'] ?? '') !== 'new') return null;
        $l = $this->db->one('SELECT * FROM ' . $this->db->t('licenses') . ' WHERE seq = ?', [(int) $order['license_seq']]);
        if (!$l || self::adminSet($l) !== true) return null;
        $c = $this->deriveAdmin((int) $l['seq'], (int) $l['created_at']);
        return hash_equals((string) $l['admin_hash'], self::adminHash($c)) ? $c : null;
    }

    /**
     * Stellt einen neuen Verwaltungscode aus und sendet ihn an die Rechnungsadresse. Der bisherige Code wird ungültig.
     * $mustMail: Der Code wird nur gespeichert, wenn die Mail verschickt werden konnte (Selbstbedienung: sonst wäre der alte Code weg und der neue unbekannt).
     * @param string $via 'self' (Kunde über «Code anfordern») oder 'backend'
     * @return array{admin:string,mailed:bool,stored:bool}|null null = Lizenz unbekannt
     */
    public function reissueAdmin(int $licSeq, string $actor, string $via, bool $mustMail): ?array
    {
        $row = $this->db->one('SELECT * FROM ' . $this->db->t('licenses') . ' WHERE seq = ?', [$licSeq]);
        if (!$row) return null;
        if (self::adminSet($row) === null) throw new ApiException('update_required', 503);
        $code = self::newAdminCode();
        $b = json_decode((string) $row['billing'], true) ?: [];
        $to = (string) ($b['email'] ?? '');
        $mailed = false;
        if ($this->mailer && $to !== '') {
            [$subj, $body] = LicenseTexts::mail((string) $row['lang'], 'admincode');
            $rep = ['{name}' => (string) (self::customerName($b) ?: $to), '{plan}' => LicenseTexts::planName((string) $row['lang'], (string) $row['plan'], (string) $row['period'], !empty($b['manual'])),
                '{admin}' => self::formatAdmin($code), '{contact}' => (string) (($this->o['contactMail'] ?? '') ?: 'kontakt@terminsuche.ch')];
            $mailed = $this->deliver($to, strtr($subj, $rep), strtr($body, $rep), (string) $row['lang'], 'admincode');
        }
        if ($mustMail && !$mailed) return ['admin' => '', 'mailed' => false, 'stored' => false];
        $stored = $this->storeAdmin($licSeq, $code);
        if ($stored) $this->log($licSeq, null, 'admin_issued', $actor !== '' ? $actor : 'system', ['via' => $via, 'old' => substr((string) $row['admin_hash'], 0, 8), 'new' => substr(self::adminHash($code), 0, 8), 'mail' => $mailed]);
        return ['admin' => $stored ? $code : '', 'mailed' => $mailed, 'stored' => $stored];
    }

    /** Selbstbedienung: Wie oft wurde der Code in den letzten 24 Stunden vom Kunden neu angefordert? (Bremse gegen Mail-Spam durch Schlüssel-Mitwisser) */
    public function adminRequestsToday(int $licSeq): int
    {
        try {
            $n = 0;
            foreach ($this->db->all('SELECT detail FROM ' . $this->db->t('events') . " WHERE license_seq = ? AND type = 'admin_issued' AND created_at > ?", [$licSeq, time() - 86400]) as $r) {
                if ((json_decode((string) $r['detail'], true)['via'] ?? '') === 'self') $n++;
            }
            return $n;
        } catch (\Throwable) { return 0; }
    }

    // ---------------------------------------------------------------- Bestellung
    /**
     * Legt Lizenz (Status «pending») und erste Rechnung an.
     * @param array{plan:string,seats:int,period:string,lang:string,billing:array} $in bereits geprüfte Eingaben
     * @return array{order:array,key:string}
     */
    public function createOrder(array $in): array
    {
        $amount = $this->pricing()->amount($in['plan'], $in['seats'], $in['period'], !empty($in['billing']['club']));
        if ($amount === null || $amount <= 0) throw new ApiException('bad_plan');
        $now = time();
        // Seit 2.46.2: Schutz gegen Rechnungs-Spam an fremde Adressen und das Verbrennen von Rechnungsnummern.
        // Die Adresse wird bei der Bestellung nicht bestätigt; je Adresse höchstens 3 Bestellungen in 24 h, insgesamt höchstens 30 pro Stunde.
        $lt = $this->db->t('licenses');
        if ((int) $this->db->one("SELECT COUNT(*) AS n FROM $lt WHERE email = ? AND created_at > ?", [(string) $in['billing']['email'], $now - 86400])['n'] >= 3) throw new ApiException('rate_limited', 429, ['Retry-After' => '3600']);
        if ((int) $this->db->one("SELECT COUNT(*) AS n FROM $lt WHERE created_at > ? AND status = 'pending'", [$now - 3600])['n'] >= 30) throw new ApiException('rate_limited', 429, ['Retry-After' => '3600']);
        $key = self::newKey(); $token = Support::randomId(16);
        // Seit 2.76.0: Bei Online-Zahlung (Payrexx) erhält die Kundschaft Schlüssel und Quittung erst nach bestätigter Zahlung (siehe markPaid / deferredKey).
        $deferred = ($this->o['provider'] ?? 'invoice') === 'payrexx';
        $billing = json_encode($in['billing'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        $seq = $this->db->transaction(function () use ($in, $amount, $now, &$key, $token, $billing, $deferred) {
            $l = $this->db->t('licenses');
            $this->db->exec("INSERT INTO $l (key_hash, plan, seats, period, status, valid_until, auto_renew, email, lang, billing, created_at, updated_at) VALUES (?, ?, ?, ?, 'pending', 0, 1, ?, ?, ?, ?, ?)",
                [self::keyHash($key), $in['plan'], $in['seats'], $in['period'], (string) $in['billing']['email'], $in['lang'], $billing, $now, $now]);
            $lic = (int) $this->db->one("SELECT seq FROM $l WHERE key_hash = ?", [self::keyHash($key)])['seq'];
            if ($deferred) { // abgeleiteter Schlüssel ersetzt den Platzhalter (erst jetzt ist die Lizenz-Nr. bekannt)
                $key = $this->deriveKey($lic, $now);
                $this->db->exec("UPDATE $l SET key_hash = ? WHERE seq = ?", [self::keyHash($key), $lic]);
            }
            return $this->insertOrder($lic, 'new', $in['plan'], $in['seats'], $in['period'], $amount, $now, Pricing::periodEnd($now, $in['period']), $billing, $in['lang'], $token);
        });
        $order = $this->order($seq);
        $order['token'] = $token;
        // Seit 2.128.0: Verwaltungscode. Online-Zahlung: abgeleitet (wie der Schlüssel) und erst nach bestätigter Zahlung herausgegeben; sonst zufällig.
        $licSeq = (int) $order['license_seq'];
        $admin = $deferred ? $this->deriveAdmin($licSeq, $now) : self::newAdminCode();
        if (!$this->storeAdmin($licSeq, $admin)) $admin = null;
        $this->log($licSeq, (int) $order['seq'], 'order_created', 'customer', ['number' => $order['number'], 'plan' => $in['plan'], 'seats' => $in['seats'], 'period' => $in['period'], 'amount' => $amount, 'provider' => $order['provider']]
            + (!empty($in['terms']) ? ['terms' => 1, 'termsLang' => (string) $in['lang']] : [])); // seit 2.135.6: Nachweis AGB-Zustimmung (Zeitpunkt = created_at des Journal-Eintrags; Sprache = Sprache der AGB-Seite)
        if (!$deferred) $this->sendOrderMail($order, 'order', $key, $token, $admin);
        $this->notify('Neue Bestellung ' . $order['number'] . ': ' . $in['plan'] . ' ' . $in['period'] . ' CHF ' . Pricing::fmt($amount) . ($deferred ? ' (Online-Zahlung, noch unbezahlt)' : ''));
        return ['order' => $order, 'key' => $deferred ? null : $key, 'admin' => $deferred ? null : $admin, 'deferred' => $deferred];
    }

    /** Fügt eine Bestellung ein (innerhalb einer Transaktion aufrufen); liefert deren seq */
    private function insertOrder(int $lic, string $type, string $plan, int $seats, string $period, int $amount, int $from, int $to, string $billing, string $lang, string $token): int
    {
        $o = $this->db->t('orders'); $m = $this->db->t('meta');
        $year = (new \DateTimeImmutable('now', new \DateTimeZone('Europe/Zurich')))->format('Y');
        $k = 'order_no_' . $year;
        $row = $this->db->one("SELECT v FROM $m WHERE k = ?" . $this->db->forUpdate(), [$k]);
        $n = $row ? (int) $row['v'] + 1 : 1;
        if ($row) $this->db->exec("UPDATE $m SET v = ? WHERE k = ?", [(string) $n, $k]);
        else $this->db->exec("INSERT INTO $m (k, v) VALUES (?, ?)", [$k, (string) $n]);
        $number = $year . '-' . str_pad((string) $n, 4, '0', STR_PAD_LEFT);
        $now = time(); $due = $now + max(1, (int) ($this->o['payDays'] ?? 30)) * 86400;
        $this->db->exec("INSERT INTO $o (number, license_seq, type, plan, seats, period, amount, vat_rate, period_from, period_to, billing, lang, status, token_hash, provider, created_at, due_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?, ?, ?)",
            [$number, $lic, $type, $plan, $seats, $period, $amount, (string) ($this->o['vatRate'] ?? '0'), $from, $to, $billing, $lang, hash('sha256', $token), (string) ($this->o['provider'] ?? 'invoice'), $now, $due]);
        $seq = (int) $this->db->one("SELECT seq FROM $o WHERE number = ?", [$number])['seq'];
        $iban = (string) (($this->o['creditor'] ?? [])['iban'] ?? '');
        [$rt, $rf] = $iban !== '' ? QrBill::reference($iban, $seq, $number) : ['NON', ''];
        $this->db->exec("UPDATE $o SET ref_type = ?, reference = ? WHERE seq = ?", [$rt, $rf, $seq]);
        return $seq;
    }

    public function order(int $seq): ?array
    {
        $r = $this->db->one('SELECT * FROM ' . $this->db->t('orders') . ' WHERE seq = ?', [$seq]);
        return $r ? $this->hydrate($r) : null;
    }

    public function orderByNumber(string $number): ?array
    {
        $r = $this->db->one('SELECT * FROM ' . $this->db->t('orders') . ' WHERE number = ?', [$number]);
        return $r ? $this->hydrate($r) : null;
    }

    private function hydrate(array $r): array
    {
        foreach (['seq', 'license_seq', 'seats', 'amount', 'period_from', 'period_to', 'created_at', 'due_at', 'paid_at'] as $k) $r[$k] = (int) $r[$k];
        $r['billing'] = json_decode((string) $r['billing'], true) ?: [];
        $r['vat_rate'] = (float) $r['vat_rate'];
        return $r;
    }

    /** Rechnungs-PDF einer Bestellung */
    public function invoicePdf(array $order): string
    {
        $c = (array) ($this->o['creditor'] ?? []);
        $c['mail'] = (string) ($this->o['contactMail'] ?? '');
        $c['qr'] = !$this->qrOff(); // seit 2.75.0: ohne QR-Rechnung kein QR-Zahlteil im PDF
        return Invoice::pdf($order, $c);
    }

    /**
     * Seit 2.89.12: Quittung (Beleg über den Zahlungseingang) als PDF; nur für bezahlte Bestellungen, sonst null.
     * BACKWARD COMPATIBILITY: neue Methode, bestehende Rechnung/Token-Abruf unverändert.
     */
    public function receiptPdf(array $order): ?string
    {
        if (($order['status'] ?? '') !== 'paid') return null;
        $lang = LicenseTexts::lang((string) $order['lang']);
        $prov = (string) ($order['provider'] ?? 'invoice');
        $manual = !empty($order['billing']['manual']);
        $via = $manual ? LicenseTexts::inv($lang, 'viaManual') : ($prov === 'payrexx' ? LicenseTexts::inv($lang, 'viaPayrexx') : LicenseTexts::inv($lang, 'viaInvoice'));
        $ref = $prov === 'payrexx' ? (string) preg_replace('/\A(?:gw:)?/', '', (string) ($order['provider_ref'] ?? '')) : '';
        $c = (array) ($this->o['creditor'] ?? []);
        $c['mail'] = (string) ($this->o['contactMail'] ?? '');
        $c['qr'] = false;
        $c['receipt'] = ['paid_at' => (int) ($order['paid_at'] ?: $order['created_at']), 'via' => $via, 'ref' => mb_substr($ref, 0, 60)];
        return Invoice::pdf($order, $c);
    }

    /**
     * Seit 2.89.17: Lizenzbeleg (Betrag 0) für eine manuell, kostenlos ausgestellte Lizenz. Es gibt dafür bewusst keine Bestellung (seit 2.42.0: kein Umsatz,
     * keine Rechnungsnummer); der Beleg wird bei Bedarf aus den Lizenzdaten erzeugt. Nummer «L-<Lizenz-Nr.>» (6-stellig).
     * BACKWARD COMPATIBILITY: keine Datenbank-Änderung; Lizenzen mit Bestellungen sind nicht betroffen.
     */
    public static function manualNumber(int $licSeq): string { return 'L-' . str_pad((string) $licSeq, 6, '0', STR_PAD_LEFT); }

    public function manualOrder(array $lic): array
    {
        $created = (int) $lic['created_at'];
        return ['seq' => 0, 'number' => self::manualNumber((int) $lic['seq']), 'license_seq' => (int) $lic['seq'], 'type' => 'new', 'plan' => (string) $lic['plan'], 'seats' => (int) $lic['seats'],
            'period' => 'year', 'amount' => 0, 'vat_rate' => 0.0, 'period_from' => $created, 'period_to' => (int) $lic['valid_until'], 'created_at' => $created, 'due_at' => $created, 'paid_at' => $created,
            'billing' => (array) $lic['billing'], 'lang' => (string) $lic['lang'], 'status' => 'paid', 'provider' => 'manual', 'ref_type' => 'NON', 'reference' => ''];
    }

    public function manualReceiptPdf(array $lic): string
    {
        $o = $this->manualOrder($lic);
        $lang = LicenseTexts::lang((string) $o['lang']);
        $c = (array) ($this->o['creditor'] ?? []);
        $c['mail'] = (string) ($this->o['contactMail'] ?? '');
        $c['qr'] = false;
        $c['receipt'] = ['free' => true, 'paid_at' => $o['created_at'], 'via' => LicenseTexts::inv($lang, 'viaFree'), 'ref' => ''];
        return Invoice::pdf($o, $c);
    }

    /** Seit 2.89.12: Bestellungen einer Lizenz für «Mein Konto → Abrechnung» (ohne Adresse und Token), neueste zuerst. */
    public function ordersOfLicense(int $licSeq): array
    {
        $rows = $this->db->all('SELECT * FROM ' . $this->db->t('orders') . ' WHERE license_seq = ? ORDER BY seq DESC', [$licSeq]);
        $out = [];
        foreach ($rows as $r) {
            $o = $this->hydrate($r);
            if ($o['status'] === 'cancelled') continue;
            $out[] = ['number' => $o['number'], 'type' => $o['type'], 'plan' => $o['plan'], 'period' => $o['period'], 'seats' => $o['seats'], 'amount' => $o['amount'],
                'created' => $o['created_at'], 'paid' => $o['paid_at'], 'from' => $o['period_from'], 'to' => $o['period_to'], 'status' => (string) $o['status'],
                'provider' => (string) $o['provider'], 'receipt' => $o['status'] === 'paid'];
        }
        return $out;
    }

    /** Zugriff auf das Rechnungs-PDF nur mit dem Token aus Mail/Bestätigung */
    public function tokenOk(array $order, string $token): bool
    {
        return $token !== '' && hash_equals((string) $order['token_hash'], hash('sha256', $token));
    }

    // ---------------------------------------------------------------- Konten nachträglich erweitern (seit 2.65.0)
    /** Kann der Kunde die Kontenzahl dieser Lizenz selbst erhöhen? Team/Organisation, aktiv und befristet, nicht manuell ausgestellt, noch unter der Obergrenze. */
    public function canExtend(array $lic): bool
    {
        $plan = (string) $lic['plan'];
        if (!\in_array($plan, ['team', 'org'], true) || !empty($lic['billing']['manual'])) return false;
        if (self::isUnlimited((int) $lic['valid_until']) || $this->state($lic) !== 'active') return false;
        return (int) $lic['seats'] < Pricing::maxSeats($plan);
    }

    /**
     * Preis der Erweiterung: Differenz der Perioden-Preise (neue minus bisherige Kontenzahl, mit Vereinsrabatt wie die Lizenz),
     * anteilig für die Restlaufzeit, aufgerundet auf 5 Rappen, mindestens CHF 1.00. Danach gilt der volle Preis mit der Verlängerung.
     * @return array{seats:int,current:int,amount:int,until:int,renewal:int,period:string}|null
     */
    public function seatsQuote(array $lic, int $newSeats, ?int $now = null): ?array
    {
        $now ??= time();
        $plan = (string) $lic['plan']; $period = (string) $lic['period']; $cur = (int) $lic['seats'];
        $club = (($lic['billing']['club'] ?? false) === true);
        if ($newSeats <= $cur || $newSeats > Pricing::maxSeats($plan)) return null;
        $p = $this->pricing();
        $old = $p->amount($plan, $cur, $period, $club); $new = $p->amount($plan, $newSeats, $period, $club);
        if ($old === null || $new === null || $new <= $old) return null;
        $until = (int) $lic['valid_until'];
        $start = (new \DateTimeImmutable('@' . $until))->setTimezone(new \DateTimeZone('Europe/Zurich'))->modify($period === 'year' ? '-1 year' : '-1 month')->getTimestamp();
        $frac = $until > $start ? max(0.0, min(1.0, ($until - $now) / ($until - $start))) : 0.0;
        $amount = max(100, (int) (ceil((($new - $old) * $frac) / 5) * 5));
        return ['seats' => $newSeats, 'current' => $cur, 'amount' => $amount, 'until' => $until, 'renewal' => $new, 'period' => $period];
    }

    /** Legt die Rechnung für die Erweiterung an (Typ «seats»). Frühere, noch offene Erweiterungsrechnungen dieser Lizenz werden storniert. */
    public function createSeatsOrder(array $lic, int $newSeats, bool $terms = false): array
    {
        $q = $this->seatsQuote($lic, $newSeats);
        if ($q === null) throw new ApiException('bad_seats');
        $now = time(); $token = Support::randomId(16);
        $billing = json_encode($lic['billing'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        $seq = $this->db->transaction(function () use ($lic, $q, $now, $token, $billing) {
            $this->db->exec('UPDATE ' . $this->db->t('orders') . " SET status = 'cancelled' WHERE license_seq = ? AND type = 'seats' AND status = 'open'", [$lic['seq']]);
            return $this->insertOrder((int) $lic['seq'], 'seats', (string) $lic['plan'], $q['seats'], (string) $lic['period'], $q['amount'], $now, $q['until'], $billing, (string) $lic['lang'], $token);
        });
        $order = $this->order($seq); $order['token'] = $token;
        $this->log((int) $lic['seq'], $seq, 'seats_order', 'customer', ['number' => $order['number'], 'from' => $q['current'], 'to' => $q['seats'], 'amount' => $q['amount']] + ($terms ? ['terms' => 1, 'termsLang' => (string) $lic['lang']] : [])); // seit 2.135.6: Nachweis AGB-Zustimmung (Zeitpunkt = created_at des Journal-Eintrags)
        $this->sendOrderMail($order, 'seats', null, $token);
        $this->notify('Erweiterung ' . $order['number'] . ': ' . $lic['plan'] . ' ' . $q['current'] . ' -> ' . $q['seats'] . ' Konten, CHF ' . Pricing::fmt($q['amount']));
        return $order;
    }

    // ---------------------------------------------------------------- Zahlung und Laufzeit
    /**
     * Erfasst eine Zahlung (Backend oder Webhook) und aktiviert/verlängert die Lizenz.
     * Jede Zahlung wird im Journal festgehalten (wer, wann, Zahlart, Beleg, Betrag, Valuta, Bemerkung).
     *
     * @param string   $via    Zahlart/Anbieter («invoice», später z. B. «stripe»)
     * @param string   $ref    Beleg-/Transaktionsnummer (Bank, Anbieter)
     * @param int|null $paidAt Valuta (Zeitpunkt des Zahlungseingangs); Standard: jetzt
     * @param string   $actor  Wer die Zahlung erfasst hat (Backend-Benutzer oder «webhook:<anbieter>»)
     * @param int|null $amount Erhaltener Betrag in Rappen; Standard: Rechnungsbetrag
     * @param bool     $reviewed Seit 2.88.0: nur true aus approveClub() – gibt eine Vereinsbestellung im Zustand «review» frei
     */
    public function markPaid(int $orderSeq, string $via = 'invoice', string $ref = '', ?int $paidAt = null, string $actor = '', string $note = '', ?int $amount = null, bool $reviewed = false): bool
    {
        $paidAt ??= time(); $mailTo = null;
        $ok = $this->db->transaction(function () use ($orderSeq, $via, $ref, $paidAt, $actor, $note, $amount, $reviewed, &$mailTo) {
            $o = $this->db->t('orders'); $l = $this->db->t('licenses');
            $r = $this->db->one("SELECT * FROM $o WHERE seq = ?" . $this->db->forUpdate(), [$orderSeq]);
            if (!$r || ($r['status'] !== 'open' && !($reviewed && $r['status'] === 'review'))) return false;
            $r = $this->hydrate($r);
            // Seit 2.88.0 (Vereinsbestellung): Eine automatische Meldung (Webhook/Rückkehr) schaltet NIE frei. Wurde der Betrag dennoch schon belastet
            // (Zahlungsart ohne Reservation), wird die Bestellung zur Prüfung geparkt – freigeschaltet wird erst durch die Freigabe im Backend.
            if (self::needsReview($r) && !$reviewed) {
                // Seit 2.119.0: Vereinsbestellung mit gespeichertem Zahlungsmittel («tok:»): belastet wird nur über die Freigabe (chargeOrder);
                // deren Bestätigung per Webhook kann früher eintreffen und wird hier ignoriert (die Freigabe verbucht selbst).
                if (str_starts_with((string) $r['provider_ref'], 'tok:')) return false;
                if ($r['status'] === 'open' && (str_starts_with($actor, 'webhook:') || str_starts_with($actor, 'return:'))) {
                    $until = time() + $this->reviewDays() * 86400;
                    $this->db->exec("UPDATE $o SET status = 'review', provider = 'payrexx', provider_ref = ?, due_at = ? WHERE seq = ? AND status = 'open'", ['chg:' . substr($ref, 0, 90), $until, $orderSeq]);
                    $this->log((int) $r['license_seq'], $orderSeq, 'club_paid_early', $actor, ['number' => $r['number'], 'ref' => substr($ref, 0, 100), 'until' => $until]);
                    $this->notify('Vereinsbestellung ' . $r['number'] . ': Der Betrag wurde bereits BELASTET (Zahlungsart ohne Reservation). Prüfen im Backend; bei Ablehnung ist eine Rückerstattung bei Payrexx nötig.');
                }
                return false;
            }
            // Seit 2.65.0: Erweiterung um Konten – Laufzeit, Plan und Abrechnungsperiode der Lizenz bleiben unverändert, nur die Kontenzahl steigt.
            if ($r['type'] === 'seats') {
                // Seit 2.100.0 (SICHERHEIT): Wurde die Lizenz seit dem Angebot verlängert (Rechnungs-Ende < aktuelle Laufzeit), ist der anteilige
                // Preis veraltet. Die Zahlung wird trotzdem verbucht (nie Geld ohne Gegenleistung), aber im Journal markiert und gemeldet.
                $licNow = $this->db->one("SELECT valid_until, status FROM $l WHERE seq = ?" . $this->db->forUpdate(), [$r['license_seq']]);
                if ($licNow && (int) $r['period_to'] > 0 && (int) $r['period_to'] < (int) $licNow['valid_until']) {
                    $this->log((int) $r['license_seq'], $orderSeq, 'seats_stale', $actor !== '' ? $actor : 'system', ['number' => $r['number'], 'quotedUntil' => (int) $r['period_to'], 'until' => (int) $licNow['valid_until']]);
                    $this->notify('Erweiterung ' . $r['number'] . ' wurde nach einer Verlängerung bezahlt: Der anteilige Preis bezog sich auf die alte Laufzeit. Differenz im Backend prüfen.');
                }
                $this->db->exec("UPDATE $o SET status = 'paid', paid_at = ?, provider = ?, provider_ref = ? WHERE seq = ?", [$paidAt, $via, substr($ref, 0, 100), $orderSeq]);
                $this->db->exec("UPDATE $l SET seats = CASE WHEN seats < ? THEN ? ELSE seats END, updated_at = ? WHERE seq = ?", [$r['seats'], $r['seats'], time(), $r['license_seq']]);
                // Offene Verlängerungsrechnung mit der alten Kontenzahl zurückziehen; der Abrechnungslauf erstellt sie mit der neuen Zahl neu.
                $this->db->exec("UPDATE $o SET status = 'cancelled' WHERE license_seq = ? AND type = 'renewal' AND status = 'open'", [$r['license_seq']]);
                $until = (int) $this->db->one("SELECT valid_until FROM $l WHERE seq = ?", [$r['license_seq']])['valid_until'];
                $this->log((int) $r['license_seq'], $orderSeq, 'paid', $actor !== '' ? $actor : 'system', [
                    'number' => $r['number'], 'via' => $via, 'ref' => substr($ref, 0, 100), 'valuta' => $paidAt,
                    'due' => $r['amount'], 'received' => $amount ?? $r['amount'], 'note' => substr($note, 0, 200), 'seats' => $r['seats'], 'until' => $until,
                ]);
                $mailTo = [$r, $until];
                return true;
            }
            $until = $r['type'] === 'renewal' ? $r['period_to'] : Pricing::periodEnd($paidAt, $r['period']);
            $from = $r['type'] === 'renewal' ? $r['period_from'] : $paidAt;
            $this->db->exec("UPDATE $o SET status = 'paid', paid_at = ?, provider = ?, provider_ref = ?, period_from = ?, period_to = ? WHERE seq = ?", [$paidAt, $via, substr($ref, 0, 100), $from, $until, $orderSeq]);
            // Seit 2.65.0: eine zwischenzeitlich bezahlte Erweiterung wird nicht durch eine ältere Verlängerungsrechnung zurückgesetzt (höhere Kontenzahl gilt)
            // Seit 2.100.0 (SICHERHEIT): Eine gesperrte Lizenz bleibt gesperrt, auch wenn eine offene Rechnung bezahlt wird (vorher: wieder «active»).
            // Die Zahlung wird verbucht und die Laufzeit gesetzt (wirksam nach «Sperre aufheben»); der Betreiber wird zur Prüfung (Rückerstattung) benachrichtigt.
            $wasBlocked = (string) ($this->db->one("SELECT status FROM $l WHERE seq = ?" . $this->db->forUpdate(), [$r['license_seq']])['status'] ?? '') === 'blocked';
            $this->db->exec("UPDATE $l SET status = CASE WHEN status = 'blocked' THEN 'blocked' ELSE 'active' END, valid_until = ?, plan = ?, seats = CASE WHEN seats > ? THEN seats ELSE ? END, period = ?, updated_at = ? WHERE seq = ?", [$until, $r['plan'], $r['seats'], $r['seats'], $r['period'], time(), $r['license_seq']]);
            // Seit 2.118.0: Der vorgemerkte Rhythmus gilt ab jetzt (Rechnung im neuen Rhythmus bezahlt) → Vormerkung löschen.
            // BACKWARD COMPATIBILITY: ohne Spalte (Datenbank-Update fehlt) bzw. ohne Vormerkung keine zusätzliche Abfrage auf die Spalte.
            $np = $this->db->one("SELECT * FROM $l WHERE seq = ?", [$r['license_seq']]);
            if ($np && (string) ($np['next_period'] ?? '') !== '' && (string) $np['next_period'] === (string) $r['period']) $this->db->exec("UPDATE $l SET next_period = '' WHERE seq = ?", [$r['license_seq']]);
            if ($wasBlocked) {
                $this->log((int) $r['license_seq'], $orderSeq, 'paid_while_blocked', $actor !== '' ? $actor : 'system', ['number' => $r['number']]);
                $this->notify('Rechnung ' . $r['number'] . ' wurde für eine GESPERRTE Lizenz bezahlt. Die Lizenz bleibt gesperrt – bitte im Backend prüfen (Rückerstattung oder Sperre aufheben).');
            }
            $this->log((int) $r['license_seq'], $orderSeq, 'paid', $actor !== '' ? $actor : 'system', [
                'number' => $r['number'], 'via' => $via, 'ref' => substr($ref, 0, 100), 'valuta' => $paidAt,
                'due' => $r['amount'], 'received' => $amount ?? $r['amount'], 'note' => substr($note, 0, 200),
                'from' => $from, 'until' => $until,
            ]);
            $mailTo = [$r, $until];
            return true;
        });
        if ($ok && $mailTo) {
            [$r, $until] = $mailTo;
            // Seit 2.76.0: Erstbestellung mit Online-Zahlung → Quittung und Lizenzschlüssel erst jetzt (nach bestätigter Zahlung)
            $r['status'] = 'paid';
            $dk = $this->deferredKey($r);
            $da = $dk !== null ? $this->deferredAdmin($r) : null; // seit 2.128.0: Verwaltungscode mit Schlüssel und Quittung
            if ($dk !== null) $this->sendSimpleMail($r, 'paidnew', ['{until}' => self::d($until), '{key}' => self::formatKey($dk), '{amount}' => Pricing::fmt((int) $r['amount']), '{date}' => self::d($paidAt), '{ref}' => $ref !== '' ? $ref : '-'], $da);
            else $this->sendSimpleMail($r, 'paid', ['{until}' => self::d($until)]);
        }
        return $ok;
    }

    /**
     * Seit 2.80.0: Merkt sich die Payrexx-Gateways einer offenen Bestellung («gw:ID,ID,…», neueste zuerst, höchstens 5) in provider_ref,
     * damit die Zahlung bei der Rückkehr aktiv bei Payrexx geprüft werden kann. Bei Zahlung wird provider_ref durch den Beleg ersetzt;
     * in der Verwaltung erscheint provider_ref nur bei bezahlten Bestellungen.
     */
    public function addGatewayId(int $orderSeq, int $gatewayId): void
    {
        $t = $this->db->t('orders');
        $r = $this->db->one("SELECT provider_ref FROM $t WHERE seq = ? AND status = 'open'", [$orderSeq]);
        if (!$r) return;
        $ids = self::gatewayIds((string) $r['provider_ref']);
        array_unshift($ids, $gatewayId);
        $ids = \array_slice(array_values(array_unique($ids)), 0, 5);
        $this->db->exec("UPDATE $t SET provider_ref = ? WHERE seq = ? AND status = 'open'", ['gw:' . implode(',', $ids), $orderSeq]);
    }

    /** @return int[] Gateway-IDs aus provider_ref («gw:…»), sonst leer */
    public static function gatewayIds(string $ref): array
    {
        if (!str_starts_with($ref, 'gw:')) return [];
        return array_values(array_filter(array_map('intval', explode(',', substr($ref, 3))), static fn (int $i): bool => $i > 0));
    }

    /**
     * Seit 2.100.0 (SICHERHEIT): Erweiterungsrechnung, deren anteiliger Preis sich auf eine inzwischen verlängerte Laufzeit bezieht.
     * Solche Rechnungen werden vor dem Start einer neuen Online-Zahlung storniert (der Kunde kann eine neue, korrekt berechnete anfordern).
     */
    public function seatsOrderStale(array $order): bool
    {
        if (($order['type'] ?? '') !== 'seats' || ($order['status'] ?? '') !== 'open' || (int) ($order['period_to'] ?? 0) <= 0) return false;
        $l = $this->db->one('SELECT valid_until FROM ' . $this->db->t('licenses') . ' WHERE seq = ?', [(int) $order['license_seq']]);
        return $l !== null && (int) $order['period_to'] < (int) $l['valid_until'];
    }

    public function cancelOrder(int $orderSeq, string $actor = '', string $note = ''): bool
    {
        $r = $this->db->one('SELECT license_seq, number FROM ' . $this->db->t('orders') . " WHERE seq = ? AND status = 'open'", [$orderSeq]);
        $n = $this->db->exec('UPDATE ' . $this->db->t('orders') . " SET status = 'cancelled' WHERE seq = ? AND status = 'open'", [$orderSeq]);
        if ($n > 0 && $r) $this->log((int) $r['license_seq'], $orderSeq, 'cancelled', $actor !== '' ? $actor : 'system', ['number' => $r['number'], 'note' => substr($note, 0, 200)]);
        return $n > 0;
    }

    /** Lizenz sperren (Missbrauch/Rückerstattung): Status «blocked», Laufzeit endet sofort */
    public function block(int $licSeq, string $actor = '', string $note = ''): void
    {
        $this->db->exec('UPDATE ' . $this->db->t('licenses') . " SET status = 'blocked', auto_renew = 0, updated_at = ? WHERE seq = ?", [time(), $licSeq]);
        $this->log($licSeq, null, 'blocked', $actor !== '' ? $actor : 'system', ['note' => substr($note, 0, 200)]);
    }

    /** Sperre aufheben: zurück zu «active» (bezahlt) bzw. «pending» (nie bezahlt) */
    public function unblock(int $licSeq, string $actor = ''): void
    {
        $n = $this->db->exec('UPDATE ' . $this->db->t('licenses') . " SET status = CASE WHEN valid_until > 0 THEN 'active' ELSE 'pending' END, updated_at = ? WHERE seq = ? AND status = 'blocked'", [time(), $licSeq]);
        if ($n > 0) $this->log($licSeq, null, 'unblocked', $actor !== '' ? $actor : 'system', []);
    }

    /** Wirksamer Zustand einer Lizenz: pending | active | grace | expired | blocked */
    public function state(array $lic, ?int $now = null): string
    {
        $now ??= time();
        if ($lic['status'] === 'blocked') return 'blocked';
        if ($lic['status'] === 'pending') return 'pending';
        $vu = (int) $lic['valid_until'];
        if ($vu > $now) return 'active';
        return $vu + $this->graceDays((string) ($lic['period'] ?? 'year')) * 86400 > $now ? 'grace' : 'expired'; // seit 2.119.0: Kulanzfrist je Rhythmus
    }

    /** Ist der Schlüssel einer aktiven (oder in der Kulanzfrist befindlichen) Lizenz zugeordnet? Speichert nichts. */
    public function activeKey(string $key): bool
    {
        if (!empty($this->o['proOpen'])) return true;
        $l = $this->byKey($key);
        return $l !== null && \in_array($this->state($l), ['active', 'grace'], true);
    }

    /** @return array|null Lizenz mit entschlüsseltem Billing; Zugriff über den Schlüssel */
    public function byKey(string $key): ?array
    {
        if (preg_match('/\A[A-Z2-9]{20}\z/D', self::normKey($key)) !== 1) return null;
        $r = $this->db->one('SELECT * FROM ' . $this->db->t('licenses') . ' WHERE key_hash = ?', [self::keyHash($key)]);
        if (!$r) return null;
        foreach (['seq', 'seats', 'valid_until', 'auto_renew', 'created_at'] as $k) $r[$k] = (int) $r[$k];
        $r['billing'] = json_decode((string) $r['billing'], true) ?: [];
        return $r;
    }

    public function setAutoRenew(int $licSeq, bool $on, string $actor = 'customer'): void
    {
        $this->log($licSeq, null, 'autorenew', $actor, ['on' => $on]);
        $this->db->transaction(function () use ($licSeq, $on) {
            $this->db->exec('UPDATE ' . $this->db->t('licenses') . ' SET auto_renew = ?, updated_at = ? WHERE seq = ?', [$on ? 1 : 0, time(), $licSeq]);
            // Wer kündigt, soll keine offene Verlängerungsrechnung mehr haben
            if (!$on) $this->db->exec('UPDATE ' . $this->db->t('orders') . " SET status = 'cancelled' WHERE license_seq = ? AND type = 'renewal' AND status = 'open'", [$licSeq]);
        });
        // Seit 2.118.0: Kündigung zurückgenommen und die Verlängerung ist schon fällig (Ablauf in den nächsten «renewDays» Tagen oder Kulanzfrist)
        // → Verlängerungsrechnung sofort erstellen statt erst beim nächsten Abrechnungslauf. BACKWARD COMPATIBILITY: sonst unverändert.
        if ($on) $this->renewIfDue($licSeq);
    }

    // ---------------------------------------------------------------- Abrechnungsrhythmus wechseln (seit 2.118.0)
    /**
     * Rhythmus der NÄCHSTEN Verlängerung: vorgemerkter Wechsel («next_period»), sonst der bisherige Rhythmus.
     * BACKWARD COMPATIBILITY: Lizenzen ohne Spalte/Wert (vor 2.118.0) verlängern sich wie bisher im Rhythmus «period».
     */
    public static function renewPeriod(array $lic): string
    {
        $n = (string) ($lic['next_period'] ?? '');
        return \in_array($n, Pricing::PERIODS, true) ? $n : (string) $lic['period'];
    }

    /** Kann die Kundschaft Laufzeit und Verlängerung selbst verwalten? Nur bezahlte Abos (nicht manuell), aktiv oder in der Kulanzfrist. */
    public function renewable(array $lic): bool
    {
        return empty($lic['billing']['manual']) && !self::isUnlimited((int) $lic['valid_until']) && \in_array($this->state($lic), ['active', 'grace'], true);
    }

    /** Seit 2.118.0: offene Verlängerungsrechnung einer Lizenz (oder null) */
    public function openRenewal(int $licSeq): ?array
    {
        $r = $this->db->one('SELECT * FROM ' . $this->db->t('orders') . " WHERE license_seq = ? AND type = 'renewal' AND status = 'open' ORDER BY seq DESC", [$licSeq]);
        return $r ? $this->hydrate($r) : null;
    }

    /**
     * Wechselt den Abrechnungsrhythmus ab der nächsten Verlängerung (Entscheid 22.11.2026: keine Gutschrift, keine Rückerstattung, die bezahlte
     * Laufzeit bleibt). Wird der bisherige Rhythmus gewählt, ist der Wechsel zurückgenommen. Eine offene Verlängerungsrechnung im alten Rhythmus
     * wird storniert und – falls die Verlängerung schon fällig ist – sofort im neuen Rhythmus neu erstellt (Mail mit neuer Rechnung).
     * Prüfung von «month_unavailable» (Monatsabo nur mit Online-Zahlung und nicht für Vereine) erfolgt in der API.
     * @return bool true, wenn sich etwas geändert hat
     */
    public function setNextPeriod(array $lic, string $period, string $actor = 'customer'): bool
    {
        if (!\in_array($period, Pricing::PERIODS, true)) throw new ApiException('bad_period');
        if (!\array_key_exists('next_period', $lic)) throw new ApiException('unavailable', 503); // Datenbank-Update 2.118.0 fehlt
        if (!$this->renewable($lic)) throw new ApiException('not_renewable', 409);
        $target = $period === (string) $lic['period'] ? '' : $period;
        if ((string) $lic['next_period'] === $target) return false;
        $seq = (int) $lic['seq']; $l = $this->db->t('licenses'); $o = $this->db->t('orders');
        $cancelled = $this->db->transaction(function () use ($seq, $target, $l, $o) {
            $this->db->exec("UPDATE $l SET next_period = ?, updated_at = ? WHERE seq = ?", [$target, time(), $seq]);
            $rows = $this->db->all("SELECT seq, number FROM $o WHERE license_seq = ? AND type = 'renewal' AND status = 'open'", [$seq]);
            if ($rows) $this->db->exec("UPDATE $o SET status = 'cancelled' WHERE license_seq = ? AND type = 'renewal' AND status = 'open'", [$seq]);
            return $rows;
        });
        $this->log($seq, null, 'period_change', $actor, ['from' => self::renewPeriod($lic), 'to' => $target !== '' ? $target : (string) $lic['period'], 'at' => (int) $lic['valid_until']]);
        foreach ($cancelled as $c) $this->log($seq, (int) $c['seq'], 'cancelled', 'system', ['number' => $c['number'], 'note' => 'Abrechnungsrhythmus gewechselt']);
        $this->renewIfDue($seq);
        return true;
    }

    /**
     * Seit 2.118.1: Vor dem Stornieren offener Verlängerungsrechnungen (Rhythmuswechsel, Kündigung) bei Payrexx nachfragen.
     * Für jede offene Verlängerungsrechnung, zu der schon eine Online-Zahlung gestartet wurde (Gateways in provider_ref «gw:…»):
     *  - Payrexx meldet die Zahlung als bestätigt → Zahlung verbuchen (markPaid, Lizenz verlängert) – es geht nie Geld ohne Gegenleistung verloren.
     *  - nicht bezahlt → Zahlungsseite bei Payrexx löschen, damit sie nach dem Stornieren nicht mehr bezahlt werden kann.
     *  - Payrexx nicht erreichbar/unklar (z. B. nur reserviert) → 'pending': der Aufrufer bricht ab (Kundschaft versucht es später erneut).
     * Rechnungen ohne gestartete Online-Zahlung sind nicht betroffen (der Link aus der Mail prüft bei jedem Klick, ob die Rechnung noch offen ist).
     * Ohne eingerichtete Online-Zahlung (Payrexx ausgeschaltet) ist keine Rückfrage möglich: Verhalten wie bisher ('clear').
     * @return string 'clear' | 'paid' | 'pending'
     */
    public function settleRenewalPayments(int $licSeq, ?PayrexxPayment $px): string
    {
        $out = 'clear';
        foreach ($this->db->all('SELECT * FROM ' . $this->db->t('orders') . " WHERE license_seq = ? AND type = 'renewal' AND status = 'open'", [$licSeq]) as $row) {
            $o = $this->hydrate($row);
            // Seit 2.119.0: Läuft gerade eine automatische Belastung (oder ist ihr Ausgang unklar), wird nichts storniert
            if ((string) ($o['charge_ref'] ?? '') !== '' || (int) ($o['charge_lock'] ?? 0) > time() - 86400) return 'pending';
            $ids = self::gatewayIds((string) $o['provider_ref']);
            if (!$ids || $px === null) continue;
            try {
                $open = [];
                foreach ($ids as $id) {
                    $r = $px->verifyGateway($id, (string) $o['number']);
                    if ($r === null) { $open[] = $id; continue; }
                    // Seit 2.119.0: nur Zahlungsmittel gespeichert (autorisiert) und keine Belastung im Gang (oben geprüft) → nichts bezahlt, Seite ist verbraucht
                    if (($r['authorized'] ?? false) === true) continue;
                    if (($r['reserved'] ?? false) === true || ($r['paid'] ?? false) !== true) return 'pending';
                    // markPaid ist idempotent; hat der Webhook die Zahlung gleichzeitig verbucht, ist die Rechnung bereits «paid»
                    if ($this->markPaid((int) $o['seq'], 'payrexx', (string) $r['ref'], null, 'check:payrexx') || (($this->order((int) $o['seq'])['status'] ?? '') === 'paid')) { $out = 'paid'; continue 2; }
                    return 'pending';
                }
                foreach ($open as $id) $px->deleteGateway($id);
                if ($open) $this->log($licSeq, (int) $o['seq'], 'pay_closed', 'system', ['number' => $o['number'], 'gateways' => \count($open)]);
            } catch (\Throwable $e) {
                error_log('terminsuche payrexx settle: ' . $e->getMessage());
                return 'pending';
            }
        }
        return $out;
    }

    /** Seit 2.118.0: erstellt die Verlängerungsrechnung einer einzelnen Lizenz, wenn sie fällig ist (gleiche Regeln wie der Abrechnungslauf). */
    public function renewIfDue(int $licSeq, ?int $now = null): bool
    {
        $now ??= time();
        $lic = $this->db->one('SELECT * FROM ' . $this->db->t('licenses') . " WHERE seq = ? AND status = 'active' AND auto_renew = 1 AND valid_until <= ?", [$licSeq, $now + max(1, (int) ($this->o['renewDays'] ?? 14)) * 86400]);
        return $lic ? $this->createRenewal($lic, $now) : false;
    }

    // ---------------------------------------------------------------- Verlängerung
    /**
     * Erstellt Verlängerungsrechnungen für aktive Abos, die in den nächsten «renewDays» Tagen ablaufen,
     * und markiert lange abgelaufene Lizenzen. Wird vom Backend und gelegentlich von der API aufgerufen.
     * @return array{created:int,expired:int}
     */
    public function runBilling(?int $now = null, bool $charge = true): array
    {
        $now ??= time(); $created = 0;
        $l = $this->db->t('licenses'); $o = $this->db->t('orders');
        $ahead = $now + max(1, (int) ($this->o['renewDays'] ?? 14)) * 86400;
        $due = $this->db->all("SELECT * FROM $l WHERE status = 'active' AND auto_renew = 1 AND valid_until <= ? AND NOT EXISTS (SELECT 1 FROM $o WHERE $o.license_seq = $l.seq AND $o.type = 'renewal' AND $o.status = 'open') LIMIT 50", [$ahead]);
        foreach ($due as $lic) if ($this->createRenewal($lic, $now)) $created++;
        // Seit 2.119.0: automatische Belastungen (nur Cron/Backend; vor dem Markieren abgelaufener Lizenzen, damit der letzte Versuch noch zählt)
        $charged = $charge ? $this->chargeDue($now) : ['paid' => 0, 'failed' => 0, 'pending' => 0];
        // Seit 2.119.0: Kulanzfrist je Rhythmus (Monatsabo / Jahresabo)
        $expired = $this->db->exec("UPDATE $l SET status = 'expired', updated_at = ? WHERE status = 'active' AND period = 'month' AND valid_until < ?", [$now, $now - $this->graceDays('month') * 86400])
                 + $this->db->exec("UPDATE $l SET status = 'expired', updated_at = ? WHERE status = 'active' AND period <> 'month' AND valid_until < ?", [$now, $now - $this->graceDays('year') * 86400]);
        try { $this->expireReviews($now); } catch (\Throwable $e) { error_log('terminsuche club expire: ' . $e->getMessage()); } // seit 2.88.0
        // Verwaiste Team-Bereiche (Lizenz gelöscht oder seit über 180 Tagen abgelaufen) entfernen (seit 2.35.0)
        try {
            $tt = $this->db->t('teams');
            $this->db->exec("DELETE FROM $tt WHERE NOT EXISTS (SELECT 1 FROM $l WHERE $l.seq = $tt.license_seq AND $l.valid_until >= ?)", [$now - 180 * 86400]);
        } catch (\Throwable $e) { error_log('terminsuche team cleanup: ' . $e->getMessage()); }
        try { (new OrgStore($this->db, $this))->cleanup(); } catch (\Throwable $e) { error_log('terminsuche org cleanup: ' . $e->getMessage()); } // seit 2.46.0
        try { (new Withdrawal($this->db, $this, $this->o, $this->mailer))->purgeExpired($now); } catch (\Throwable $e) { error_log('terminsuche withdrawal purge: ' . $e->getMessage()); } // seit 2.136.1: abgelaufene Widerrufs-Einträge löschen (höchstens einmal je 20 Stunden)
        return ['created' => $created, 'expired' => $expired, 'charged' => $charged];
    }

    /**
     * Eine Verlängerungsrechnung anlegen und versenden ($lic = Datenbankzeile der Lizenz). Seit 2.118.0 aus runBilling() ausgelagert (Verhalten
     * unverändert) und mit dem vorgemerkten Rhythmus («next_period»). Ist der neue Rhythmus nicht berechenbar (z. B. Vereinsrabatt + Monat),
     * gilt wie bisher der bisherige Rhythmus.
     */
    private function createRenewal(array $lic, ?int $now = null): bool
    {
        $now ??= time();
        $l = $this->db->t('licenses'); $o = $this->db->t('orders');
        // Seit 2.119.0: Mit hinterlegtem Zahlungsmittel wird die Verlängerung erst kurz vorher angekündigt (Jahr 7, Monat 3 Tage) und am Ablauftag
        // automatisch belastet. Ohne Zahlungsmittel wie bisher früh (renewDays) mit Zahlungslink – beim Bezahlen wird das Zahlungsmittel gespeichert.
        $auto = $this->autoPay($lic);
        if ($auto && (int) $lic['valid_until'] > $now + self::ANNOUNCE_DAYS[(string) $lic['period'] === 'month' ? 'month' : 'year'] * 86400) return false;
        $plan = (string) $lic['plan']; $seats = (int) $lic['seats'];
        // Seit 2.50.0: Vereinsrabatt wird aus den Rechnungsdaten der Lizenz übernommen (BACKWARD COMPATIBILITY: fehlt «club» = Normalpreis)
        $club = (((array) json_decode((string) $lic['billing'], true))['club'] ?? false) === true;
        $period = self::renewPeriod($lic);
        $amount = $this->pricing()->amount($plan, $seats, $period, $club);
        if ($amount === null && $period !== (string) $lic['period']) { $period = (string) $lic['period']; $amount = $this->pricing()->amount($plan, $seats, $period, $club); }
        if ($amount === null) return false;
        $from = (int) $lic['valid_until']; $to = Pricing::periodEnd($from, $period); $token = Support::randomId(16);
        // Seit 2.100.0 (SICHERHEIT): Prüfung und Anlage atomar (Lizenzzeile gesperrt, erneute Prüfung), damit gleichzeitige Abrechnungsläufe
        // (API-Zufallsaufruf und Backend) keine doppelte Verlängerungsrechnung samt Mail erzeugen.
        $seq = $this->db->transaction(function () use ($lic, $l, $o, $plan, $seats, $period, $amount, $from, $to, $token) {
            $cur = $this->db->one("SELECT valid_until, status, auto_renew FROM $l WHERE seq = ?" . $this->db->forUpdate(), [(int) $lic['seq']]);
            if (!$cur || (int) $cur['valid_until'] !== $from || (string) $cur['status'] !== 'active' || (int) $cur['auto_renew'] !== 1) return null;
            if ($this->db->one("SELECT seq FROM $o WHERE license_seq = ? AND type = 'renewal' AND status = 'open'", [(int) $lic['seq']])) return null;
            return $this->insertOrder((int) $lic['seq'], 'renewal', $plan, $seats, $period, $amount, $from, $to, (string) $lic['billing'], (string) $lic['lang'], $token);
        });
        if ($seq === null) return false;
        $order = $this->order($seq);
        $this->log((int) $lic['seq'], (int) $order['seq'], 'renewal_created', 'system', ['number' => $order['number'], 'amount' => $amount, 'from' => $from, 'to' => $to] + ($period !== (string) $lic['period'] ? ['period' => $period] : []) + ($auto ? ['auto' => true] : []));
        if ($auto) {
            $this->db->exec("UPDATE $o SET next_try = ? WHERE seq = ?", [max(1, $from), (int) $order['seq']]);
            $this->sendSimpleMail($order, 'renewauto', ['{amount}' => Pricing::fmt($amount), '{date}' => self::d($from)]);
            $this->db->exec("UPDATE $o SET mail_sent = 1 WHERE seq = ?", [(int) $order['seq']]);
        } else {
            $this->sendOrderMail($order, 'renewal', null, $token);
        }
        return true;
    }

    // ---------------------------------------------------------------- Manuell ausgestellte Lizenzen (seit 2.42.0)
    /** Sentinel «unbefristet» (1.1.2100): läuft nie ab, wird nie abgerechnet; passt in INT UNSIGNED */
    public const UNLIMITED = 4102444800;
    public const MANUAL_PLANS = ['pro', 'team', 'org'];
    public const MANUAL_KINDS = ['gift', 'test', 'partner', 'other'];

    public static function isUnlimited(int $validUntil): bool { return $validUntil >= self::UNLIMITED; }

    /**
     * Stellt eine Lizenz ohne Bestellung und Rechnung aus (Gratis-, Test-, Partner- oder Organisationslizenz).
     * Der Grund ist Pflicht und steht im Journal (Eintrag «manuell ausgestellt»). Es entsteht keine Rechnung
     * und keine Verlängerung; die Lizenz fehlt deshalb in Umsatz und Zahlungs-Export. Gespeichert wird nur der Hash.
     * @param array{plan:string,seats:int,until:int,kind:string,reason:string,name:string,company:string,email:string,lang:string} $in until = 0 → unbefristet
     * @return array{seq:int,key:string,mailed:bool}
     */
    public function issueManual(array $in, string $actor, bool $mail = false): array
    {
        if (!\in_array($in['plan'], self::MANUAL_PLANS, true)) throw new ApiException('bad_plan');
        $kind = \in_array($in['kind'], self::MANUAL_KINDS, true) ? $in['kind'] : 'other';
        $reason = trim($in['reason']);
        if ($reason === '') throw new ApiException('reason_required');
        $until = (int) $in['until'] > 0 ? (int) $in['until'] : self::UNLIMITED;
        $seats = max(1, min(Pricing::SEATS_MAX, (int) $in['seats']));
        $lang = \in_array($in['lang'], ['de', 'ch', 'fr', 'it', 'en'], true) ? $in['lang'] : 'de';
        $now = time(); $key = self::newKey();
        $billing = json_encode(['name' => substr(trim($in['name']), 0, 120), 'company' => substr(trim($in['company']), 0, 120), 'email' => substr(trim($in['email']), 0, 190),
            'manual' => ['kind' => $kind, 'reason' => substr($reason, 0, 200)]], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        $l = $this->db->t('licenses');
        $seq = $this->db->transaction(function () use ($l, $in, $key, $seats, $until, $lang, $billing, $now) {
            $this->db->exec("INSERT INTO $l (key_hash, plan, seats, period, status, valid_until, auto_renew, email, lang, billing, created_at, updated_at) VALUES (?, ?, ?, 'year', 'active', ?, 0, ?, ?, ?, ?, ?)",
                [self::keyHash($key), $in['plan'], $seats, $until, substr(trim($in['email']), 0, 190), $lang, $billing, $now, $now]);
            return (int) $this->db->one("SELECT seq FROM $l WHERE key_hash = ?", [self::keyHash($key)])['seq'];
        });
        $this->log($seq, null, 'granted', $actor !== '' ? $actor : 'system', ['kind' => $kind, 'plan' => $in['plan'], 'seats' => $seats, 'until' => $until, 'note' => substr($reason, 0, 200)]);
        $admin = self::newAdminCode(); // seit 2.128.0
        if (!$this->storeAdmin($seq, $admin)) $admin = '';
        $mailed = false; $to = trim($in['email']);
        if ($mail && $this->mailer && $to !== '') {
            [$subj, $body] = LicenseTexts::mail($lang, 'issued');
            $rep = ['{name}' => (string) (self::customerName(['name' => $in['name'], 'company' => $in['company']]) ?: $to), '{plan}' => LicenseTexts::planName($lang, $in['plan'], 'year', true), '{key}' => self::formatKey($key),
                '{until}' => self::isUnlimited($until) ? LicenseTexts::unlimited($lang) : self::d($until)];
            $body = $admin !== '' ? LicenseTexts::withAdmin($lang, $body) : $body;
            $mailed = $this->deliver($to, strtr($subj, $rep), strtr($body, $rep + ['{admin}' => $admin !== '' ? self::formatAdmin($admin) : '']), $lang, 'issued');
        }
        return ['seq' => $seq, 'key' => $key, 'admin' => $admin, 'mailed' => $mailed];
    }

    /** Ablaufdatum einer manuell ausgestellten Lizenz ändern (0 = unbefristet), mit Journal */
    public function setValidUntil(int $licSeq, int $until, string $actor, string $note = ''): bool
    {
        $until = $until > 0 ? $until : self::UNLIMITED;
        $n = $this->db->exec('UPDATE ' . $this->db->t('licenses') . " SET valid_until = ?, status = CASE WHEN status = 'blocked' THEN 'blocked' ELSE 'active' END, updated_at = ? WHERE seq = ? AND auto_renew = 0", [$until, time(), $licSeq]);
        if ($n > 0) $this->log($licSeq, null, 'term_changed', $actor !== '' ? $actor : 'system', ['until' => $until, 'note' => substr($note, 0, 200)]);
        return $n > 0;
    }

    // ---------------------------------------------------------------- Journal, Kundenübersicht, Schlüssel neu ausstellen (seit 2.41.0)
    /**
     * Hängt einen Eintrag ans Lizenz-Journal an (nur anfügen, nie ändern oder löschen; 10 Jahre aufbewahren).
     * Das Journal enthält nie den Lizenzschlüssel, nur Beträge, Daten, Belege und den Namen des Bearbeiters.
     */
    public function log(int $licSeq, ?int $orderSeq, string $type, string $actor, array $detail = []): void
    {
        try {
            $this->db->exec('INSERT INTO ' . $this->db->t('events') . ' (license_seq, order_seq, type, actor, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)',
                [$licSeq, (int) $orderSeq, substr($type, 0, 20), substr($actor, 0, 100), json_encode($detail, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?: '{}', time()]);
        } catch (\Throwable $e) {
            error_log('terminsuche journal: ' . $e->getMessage()); // Tabelle fehlt z. B. vor dem Datenbank-Update
        }
    }

    /** Anzeigename des Kunden aus den Rechnungsdaten: «Firma, Name» bzw. «Name» */
    public static function customerName(array $billing): string
    {
        $c = trim((string) ($billing['company'] ?? '')); $n = trim((string) ($billing['name'] ?? ''));
        return $c !== '' ? ($n !== '' ? $c . ', ' . $n : $c) : $n;
    }

    /** Lizenz mit Rechnungsdaten, allen Bestellungen und dem Journal (neueste zuerst); null, wenn unbekannt */
    public function licenseDetail(int $licSeq): ?array
    {
        $r = $this->db->one('SELECT * FROM ' . $this->db->t('licenses') . ' WHERE seq = ?', [$licSeq]);
        if (!$r) return null;
        foreach (['seq', 'seats', 'valid_until', 'auto_renew', 'created_at', 'updated_at'] as $k) $r[$k] = (int) $r[$k];
        $r['billing'] = json_decode((string) $r['billing'], true) ?: [];
        $r['state'] = $this->state($r);
        $r['hash8'] = substr((string) $r['key_hash'], 0, 8);
        $r['adminSet'] = self::adminSet($r); // seit 2.128.0: null = Spalte fehlt
        $r['adminHash8'] = $r['adminSet'] ? substr((string) $r['admin_hash'], 0, 8) : '';
        unset($r['key_hash'], $r['admin_hash']);
        $orders = [];
        foreach ($this->db->all('SELECT * FROM ' . $this->db->t('orders') . ' WHERE license_seq = ? ORDER BY seq DESC', [$licSeq]) as $o) $orders[] = $this->hydrate($o);
        $events = [];
        try {
            foreach ($this->db->all('SELECT * FROM ' . $this->db->t('events') . ' WHERE license_seq = ? ORDER BY seq DESC LIMIT 500', [$licSeq]) as $e) {
                $e['detail'] = json_decode((string) $e['detail'], true) ?: [];
                $events[] = $e;
            }
        } catch (\Throwable $e) { /* Journal-Tabelle fehlt vor dem Datenbank-Update */ }
        return ['license' => $r, 'orders' => $orders, 'events' => $events];
    }

    /**
     * Stellt einen neuen Lizenzschlüssel aus (verlorener Schlüssel) und macht den alten ungültig.
     * Lizenz, Bestellungen, Rechnungen und Laufzeit bleiben unverändert. Der neue Schlüssel wird an die
     * Rechnungsadresse gesendet und einmalig zurückgegeben; gespeichert wird nur sein Hash.
     * @return array{key:string,mailed:bool}|null
     */
    public function reissueKey(int $licSeq, string $actor, bool $mail = true): ?array
    {
        $l = $this->db->t('licenses');
        $row = $this->db->one("SELECT * FROM $l WHERE seq = ?", [$licSeq]);
        if (!$row) return null;
        $key = self::newKey();
        $this->db->transaction(function () use ($l, $licSeq, $key, $row, $actor) {
            $this->db->exec("UPDATE $l SET key_hash = ?, updated_at = ? WHERE seq = ?", [self::keyHash($key), time(), $licSeq]);
            $this->log($licSeq, null, 'key_reissued', $actor !== '' ? $actor : 'system', ['old' => substr((string) $row['key_hash'], 0, 8), 'new' => substr(self::keyHash($key), 0, 8)]);
        });
        $mailed = false;
        $b = json_decode((string) $row['billing'], true) ?: [];
        $to = (string) ($b['email'] ?? '');
        if ($mail && $this->mailer && $to !== '') {
            [$subj, $body] = LicenseTexts::mail((string) $row['lang'], 'reissue');
            $rep = ['{name}' => (string) (self::customerName($b) ?: $to), '{plan}' => LicenseTexts::planName((string) $row['lang'], (string) $row['plan'], (string) $row['period']), '{key}' => self::formatKey($key)];
            $mailed = $this->deliver($to, strtr($subj, $rep), strtr($body, $rep), (string) $row['lang'], 'reissue');
        }
        return ['key' => $key, 'mailed' => $mailed];
    }

    /**
     * Bestellungen für die Buchhaltung (CSV): eine Zeile je Rechnung mit Kunde, Plan, Betrag, Zahlungseingang und Beleg.
     * @return list<list<string>> erste Zeile = Kopfzeile
     */
    public function exportRows(?int $year = null): array
    {
        $o = $this->db->t('orders'); $l = $this->db->t('licenses');
        $rows = $this->db->all("SELECT o.*, l.status AS lic_status FROM $o o LEFT JOIN $l l ON l.seq = o.license_seq ORDER BY o.seq ASC");
        $tz = new \DateTimeZone('Europe/Zurich');
        $d = static fn (int $ts): string => $ts > 0 ? (new \DateTimeImmutable('@' . $ts))->setTimezone($tz)->format('d.m.Y') : '';
        $out = [['Rechnungsnummer', 'Typ', 'Rechnungsdatum', 'Kunde', 'Firma', 'Name', 'E-Mail', 'Strasse', 'PLZ', 'Ort', 'Land', 'Plan', 'Plätze', 'Laufzeit', 'Leistung von', 'Leistung bis', 'Betrag CHF', 'MWST-Satz %', 'Status', 'Fällig am', 'Bezahlt am', 'Zahlart', 'Beleg/Referenz', 'Zahlungsreferenz (QR)', 'Lizenz-Nr.']];
        // Seit 2.136.0 (Widerruf): erstattete Widerrufe als eigene Gegenbuchung (negativer Betrag) direkt unter der ursprünglichen Zahlung. Die Zeile nennt
        // Rechnungsnummer und Payrexx-Transaktion der Zahlung, damit Zahlung und Rückerstattung eindeutig zusammengehören.
        // BACKWARD COMPATIBILITY: ohne die Tabelle (Datenbank-Update fehlt) unverändert; die ursprüngliche Zeile bleibt wie bisher (Status «paid»).
        $wdr = [];
        try { foreach ($this->db->all('SELECT * FROM ' . $this->db->t('withdrawals') . " WHERE status = 'refunded' ORDER BY seq ASC") as $w) $wdr[(int) $w['order_seq']] = $w; }
        catch (\Throwable) { /* Tabelle fehlt vor 2.136.0 */ }
        $wdRow = function (array $r, array $w) use ($d): array {
            $b = $r['billing']; $at = (int) $w['decided_at'] > 0 ? (int) $w['decided_at'] : (int) $w['created_at'];
            return [(string) $r['number'] . '-W', 'withdrawal', $d($at), self::customerName($b), (string) ($b['company'] ?? ''), (string) ($b['name'] ?? ''), (string) ($b['email'] ?? ''),
                trim((string) ($b['street'] ?? '') . ' ' . (string) ($b['nr'] ?? '')), (string) ($b['zip'] ?? ''), (string) ($b['city'] ?? ''), (string) ($b['country'] ?? ''),
                strtoupper((string) $r['plan']), (string) $r['seats'], (string) $r['period'], '', '', '-' . number_format($r['amount'] / 100, 2, '.', ''), rtrim(rtrim(number_format($r['vat_rate'], 2, '.', ''), '0'), '.'),
                'refunded', '', $d($at), (string) $r['provider'],
                'Widerruf zu Zahlung ' . $r['number'] . ' (Zahlungsbeleg ' . (string) $r['provider_ref'] . ')' . ((string) $w['refund_ref'] !== '' ? ' · Erstattung ' . $w['refund_ref'] : ''),
                (string) $r['reference'], (string) $r['license_seq']];
        };
        $tail = [];
        foreach ($rows as $r) {
            $r = $this->hydrate($r);
            $inYear = static fn (int $ts): bool => $year === null || (int) (new \DateTimeImmutable('@' . $ts))->setTimezone(new \DateTimeZone('Europe/Zurich'))->format('Y') === $year;
            $w = $wdr[(int) $r['seq']] ?? null;
            $wAt = $w ? ((int) $w['decided_at'] > 0 ? (int) $w['decided_at'] : (int) $w['created_at']) : 0;
            if ($year !== null && (int) (new \DateTimeImmutable('@' . $r['created_at']))->setTimezone($tz)->format('Y') !== $year) { if ($w && $inYear($wAt)) $tail[] = $wdRow($r, $w); continue; }
            $b = $r['billing'];
            $out[] = [(string) $r['number'], (string) $r['type'], $d($r['created_at']), self::customerName($b), (string) ($b['company'] ?? ''), (string) ($b['name'] ?? ''), (string) ($b['email'] ?? ''),
                trim((string) ($b['street'] ?? '') . ' ' . (string) ($b['nr'] ?? '')), (string) ($b['zip'] ?? ''), (string) ($b['city'] ?? ''), (string) ($b['country'] ?? ''),
                strtoupper((string) $r['plan']), (string) $r['seats'], (string) $r['period'], $d($r['period_from']), $d($r['period_to']), number_format($r['amount'] / 100, 2, '.', ''), rtrim(rtrim(number_format($r['vat_rate'], 2, '.', ''), '0'), '.'),
                (string) $r['status'], $d($r['due_at']), $d($r['paid_at']), (string) $r['provider'], (string) $r['provider_ref'], (string) $r['reference'], (string) $r['license_seq']];
            if ($w && $inYear($wAt)) $out[] = $wdRow($r, $w);
        }
        foreach ($tail as $t) $out[] = $t; // Erstattung in einem anderen Jahr als die Zahlung (Bezug steht in der Spalte «Beleg/Referenz»)
        return $out;
    }

    // ---------------------------------------------------------------- Mails
    private static function d(int $ts): string
    {
        return (new \DateTimeImmutable('@' . $ts))->setTimezone(new \DateTimeZone('Europe/Zurich'))->format('d.m.Y');
    }

    public function invoiceUrl(array $order, string $token): string
    {
        $base = rtrim((string) ($this->o['baseUrl'] ?? ''), '/');
        return $base . '/index.php?option=com_terminsuche&task=api.license&format=raw&action=invoice&n=' . rawurlencode((string) $order['number']) . '&t=' . rawurlencode($token);
    }

    /** Seit 2.60.0: Adresse «Jetzt bezahlen» (erstellt beim Klick das Payrexx-Gateway und leitet weiter) */
    public function payUrl(array $order, string $token): string
    {
        $base = rtrim((string) ($this->o['baseUrl'] ?? ''), '/');
        return $base . '/index.php?option=com_terminsuche&task=api.license&format=raw&action=pay&n=' . rawurlencode((string) $order['number']) . '&t=' . rawurlencode($token);
    }

    private function sendOrderMail(array $order, string $kind, ?string $key, string $token, ?string $admin = null): void
    {
        $b = $order['billing'];
        [$subj, $body] = LicenseTexts::mail((string) $order['lang'], $kind);
        if ($admin !== null && $admin !== '') $body = LicenseTexts::withAdmin((string) $order['lang'], $body); // seit 2.128.0
        // Seit 2.60.0: Bestellungen mit Online-Zahlung (Payrexx) erhalten zusätzlich den Zahlungslink; die Rechnung (QR-Zahlteil) bleibt als Alternative
        if (($order['provider'] ?? '') === 'payrexx') {
            $pl = strtr(LicenseTexts::payLine((string) $order['lang']), ['{paylink}' => $this->payUrl($order, $token)]);
            if ($this->qrOff()) $pl = strtok($pl, "\n") ?: $pl; // seit 2.77.0: ohne QR-Rechnung kein Hinweis auf Überweisung mit QR-Zahlteil
            $body .= "\n\n" . $pl;
            if ($kind === 'renewal') $body .= "\n" . LicenseTexts::autoHint((string) $order['lang']); // seit 2.119.0
        }
        // Seit 2.75.0: ohne QR-Rechnung entfällt die Zeile mit dem Rechnungslink (PDF) in allen Sprachen
        if ($this->qrOff()) $body = preg_replace('/^[^\n]*\{link\}[^\n]*\n?/m', '', $body) ?? $body;
        $rep = [
            '{n}' => $order['number'], '{name}' => (string) (($b['name'] ?? '') ?: ($b['company'] ?? '')), '{amount}' => Pricing::fmt($order['amount']),
            '{due}' => self::d($order['due_at']), '{plan}' => LicenseTexts::planName((string) $order['lang'], $order['plan'], $order['period']),
            '{link}' => $this->invoiceUrl($order, $token), '{key}' => $key !== null ? self::formatKey($key) : '',
            '{admin}' => $admin !== null && $admin !== '' ? self::formatAdmin($admin) : '',
        ];
        $to = (string) ($b['email'] ?? '');
        $sent = $this->mailer && $to !== '' && $this->deliver($to, strtr($subj, $rep), strtr($body, $rep), (string) $order['lang'], $kind);
        $this->db->exec('UPDATE ' . $this->db->t('orders') . ' SET mail_sent = ? WHERE seq = ?', [$sent ? 1 : 0, $order['seq']]);
    }

    private function sendSimpleMail(array $order, string $kind, array $extra, ?string $admin = null): void
    {
        $b = $order['billing']; $to = (string) ($b['email'] ?? '');
        if (!$this->mailer || $to === '') return;
        [$subj, $body] = LicenseTexts::mail((string) $order['lang'], $kind);
        if ($admin !== null && $admin !== '') { $body = LicenseTexts::withAdmin((string) $order['lang'], $body); $extra['{admin}'] = self::formatAdmin($admin); } // seit 2.128.0
        $rep = ['{n}' => $order['number'], '{name}' => (string) (($b['name'] ?? '') ?: ($b['company'] ?? '')), '{plan}' => LicenseTexts::planName((string) $order['lang'], $order['plan'], $order['period'])] + $extra;
        $this->deliver($to, strtr($subj, $rep), strtr($body, $rep), (string) $order['lang'], $kind);
    }

    /** Seit 2.77.0: Infomails als HTML (mit Klartext als Alternative), sofern der Mailer das kann; sonst wie bisher Klartext. */
    private function deliver(string $to, string $subject, string $text, string $lang, string $kind = ''): bool
    {
        return MailHtml::send($this->mailer, $to, $subject, $text, $lang, $kind); // seit 2.139.0: Mailart für Symbol/Kennzeichnung im Design-System
    }

    private function notify(string $text): void
    {
        $to = (string) ($this->o['notify'] ?? '');
        if ($this->mailer && $to !== '' && FormApi::validEmail($to)) MailHtml::send($this->mailer, $to, 'terminsuche.ch Premium', $text, 'de', 'op_notice');
    }
}
