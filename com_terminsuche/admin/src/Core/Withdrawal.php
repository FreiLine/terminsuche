<?php
/**
 * terminsuche – Widerruf (14 Tage nach dem Erstkauf; seit 2.136.0).
 *
 * Vertragliches Widerrufsrecht gemäss AGB (das Schweizer Recht kennt für Online-Käufe kein gesetzliches). Regeln (Entscheide des Inhabers 29.11.2026):
 *  - nur der ERSTKAUF einer Lizenz (Bestellung Typ «new», bezahlt), innerhalb von 14 Tagen nach Zahlungseingang; alle Pläne, nur Privatkunden
 *    (Vereinsbestellungen und manuell ausgestellte Lizenzen sind ausgeschlossen); je Bestellung nur ein Widerruf (UNIQUE order_seq);
 *  - Abgleich gegen das Register #__terminsuche_withdrawals: Hash der normalisierten E-Mail-Adresse UND/ODER Hash eines von Payrexx gemeldeten
 *    Kartenmerkmals. Kein früherer Widerruf → automatische Rückerstattung per Payrexx-API und sofortiges Ende der Lizenz. Früherer Widerruf erkannt →
 *    Status «review»: Lizenz läuft bis zum Entscheid im Backend weiter (Freigabe oder Ablehnung), Kundschaft erhält den Hinweis «2–3 Werktage»;
 *  - Der Betreiber kann bei Missbrauchsverdacht den Widerruf unterbinden (Ablehnung im Backend);
 *  - Jeder Fall geht als Mail mit Wichtigkeit «hoch» an den Betreiber (alle Angaben für eine manuelle Rückerstattung bei Payrexx).
 * Fehler/unklarer Ausgang der automatischen Rückerstattung → Status «manual» (nie automatisch ein zweites Mal erstatten).
 *
 * Datenschutz: Das Register enthält nur gesalzene Hashes (HMAC) – nie Klartext-E-Mail, nie Kartendaten. Zero-Knowledge bleibt unberührt (keine Umfragedaten).
 * BACKWARD COMPATIBILITY: neue Tabelle (additiv); fehlt sie, meldet ready() false und der Widerruf ist nicht verfügbar – alles andere unverändert.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

final class Withdrawal
{
    public const DAYS = 14;
    public const OPERATOR = 'kontakt@terminsuche.ch';
    /** Status: review = Prüfung (früherer Widerruf erkannt) · processing = Rückerstattung läuft · refunded · manual = manuell bei Payrexx erstatten · rejected */
    public const STATUS = ['review', 'processing', 'refunded', 'manual', 'rejected'];

    public function __construct(private Db $db, private LicenseService $svc, private array $o = [], private ?Mailer $mailer = null, private ?PayrexxPayment $px = null) {}

    /** Gibt es die Register-Tabelle (Datenbank-Update 2.136.0 ausgeführt)? */
    public function ready(): bool
    {
        try { $this->db->one('SELECT seq FROM ' . $this->db->t('withdrawals') . ' LIMIT 1'); return true; }
        catch (\Throwable) { return false; }
    }

    private function px(): ?PayrexxPayment
    {
        if ($this->px !== null) return $this->px;
        if (!$this->svc->online()) return null;
        $p = Payments::provider('payrexx', $this->o);
        return $p instanceof PayrexxPayment ? $p : null;
    }

    private function autoOn(): bool { return ($this->o['withdrawAuto'] ?? true) !== false; }
    private function operator(): string
    {
        $m = trim((string) ($this->o['withdrawMail'] ?? ''));
        return FormApi::validEmail($m) ? $m : self::OPERATOR;
    }

    // ---------------------------------------------------------------- Register: Hashes
    /** E-Mail vergleichbar machen: klein, ohne «+Zusatz»; bei Gmail ohne Punkte (googlemail = gmail). Gegen einfache Umgehung durch Alias-Adressen. */
    public static function normEmail(string $email): string
    {
        $e = strtolower(trim($email));
        $at = strrpos($e, '@');
        if ($at === false || $at < 1) return $e;
        $local = substr($e, 0, $at); $dom = substr($e, $at + 1);
        $plus = strpos($local, '+'); if ($plus !== false && $plus > 0) $local = substr($local, 0, $plus);
        if ($dom === 'googlemail.com') $dom = 'gmail.com';
        if ($dom === 'gmail.com') $local = str_replace('.', '', $local);
        return $local . '@' . $dom;
    }
    public function hashEmail(string $email): string { return hash_hmac('sha256', 'e|' . self::normEmail($email), $this->svc->hmacSecret('withdraw')); }
    public function hashPay(string $fp): string { return $fp === '' ? '' : hash_hmac('sha256', 'p|' . $fp, $this->svc->hmacSecret('withdraw')); }

    // ---------------------------------------------------------------- Berechtigung
    /**
     * Darf diese Lizenz jetzt widerrufen? @return array{ok:bool,code:string,order?:array,until?:int,amount?:int,status?:string,at?:int}
     * code: ok · unavailable (Tabelle fehlt) · manual/club/blocked (nicht berechtigt) · no_purchase · expired · done/pending (schon erfolgt bzw. in Prüfung)
     */
    public function eligibility(array $lic, ?int $now = null): array
    {
        $now ??= time();
        if (!$this->ready()) return ['ok' => false, 'code' => 'unavailable'];
        if (!empty($lic['billing']['manual'])) return ['ok' => false, 'code' => 'manual'];
        if (($lic['billing']['club'] ?? false) === true) return ['ok' => false, 'code' => 'club'];
        $r = $this->db->one('SELECT * FROM ' . $this->db->t('orders') . " WHERE license_seq = ? AND type = 'new' AND status = 'paid' ORDER BY seq ASC LIMIT 1", [(int) $lic['seq']]);
        if (!$r) return ['ok' => false, 'code' => 'no_purchase'];
        $o = $this->svc->order((int) $r['seq']);
        if (!$o || (($o['billing']['club'] ?? false) === true)) return ['ok' => false, 'code' => 'club'];
        $w = $this->db->one('SELECT status, created_at FROM ' . $this->db->t('withdrawals') . ' WHERE order_seq = ?', [(int) $o['seq']]);
        if ($w) return ['ok' => false, 'code' => in_array($w['status'], ['review', 'processing'], true) ? 'pending' : 'done', 'status' => (string) $w['status'], 'at' => (int) $w['created_at']];
        // Eine vom Betreiber gesperrte Lizenz (z. B. Missbrauchsverdacht) kann nicht selbst widerrufen werden – so bleibt die Sperre das Mittel gegen Missbrauch
        if (($lic['status'] ?? '') === 'blocked') return ['ok' => false, 'code' => 'blocked'];
        $until = (int) $o['paid_at'] + self::DAYS * 86400;
        if ($now > $until) return ['ok' => false, 'code' => 'expired', 'until' => $until];
        return ['ok' => true, 'code' => 'ok', 'order' => $o, 'until' => $until, 'amount' => (int) $o['amount']];
    }

    // ---------------------------------------------------------------- Widerruf auslösen (Kundschaft)
    /**
     * Widerruf erklären. Wirft ApiException (409) wenn nicht berechtigt. @return array{result:string,amount:int,number:string} result: refunded | manual | review
     * Reihenfolge: (1) Eintrag im Register (UNIQUE je Bestellung, schützt vor Doppelklick) → (2) Abgleich → (3) Rückerstattung bzw. Prüfung → (4) Mails.
     */
    public function request(array $lic, string $lang): array
    {
        $el = $this->eligibility($lic);
        if (!$el['ok']) throw new ApiException('wd_' . $el['code'], 409);
        $o = $el['order']; $seq = (int) $o['seq']; $licSeq = (int) $lic['seq']; $t = $this->db->t('withdrawals');
        $email = (string) (($o['billing']['email'] ?? '') ?: ($lic['billing']['email'] ?? ''));
        $eh = $this->hashEmail($email !== '' ? $email : 'none:' . $licSeq);
        $tx = self::txId($o); $px = $this->px(); $fp = '';
        if ($px !== null && $tx > 0) { try { $fp = (string) ($px->transaction($tx)['fp'] ?? ''); } catch (\Throwable $e) { error_log('terminsuche withdrawal fp: ' . $e->getMessage()); } }
        $ph = $this->hashPay($fp);
        $auto = $this->autoOn() && $px !== null && $tx > 0 && (string) $o['provider'] === 'payrexx';
        $prior = null; $hitBy = '';
        try {
            $this->db->transaction(function () use ($t, $licSeq, $seq, $o, $eh, $ph, $auto, $lang, $email, &$prior, &$hitBy) {
                $this->db->one('SELECT seq FROM ' . $this->db->t('licenses') . ' WHERE seq = ?' . $this->db->forUpdate(), [$licSeq]);
                if ($email === '') { $prior = ['seq' => 0]; $hitBy = 'no_email'; }
                else {
                    $p = $this->db->one("SELECT seq, license_seq, order_number, status, created_at, email_hash, pay_hash FROM $t WHERE email_hash = ? OR (? <> '' AND pay_hash = ?) ORDER BY seq ASC LIMIT 1", [$eh, $ph, $ph]);
                    if ($p) { $prior = $p; $hitBy = (string) $p['email_hash'] === $eh ? 'email' : 'pay'; }
                }
                $status = $prior ? 'review' : ($auto ? 'processing' : 'manual');
                $reason = $prior ? 'repeat_' . $hitBy : ($auto ? '' : 'no_auto');
                $this->db->exec("INSERT INTO $t (license_seq, order_seq, order_number, email_hash, pay_hash, status, reason, amount, tx_ref, lang, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    [$licSeq, $seq, (string) $o['number'], $eh, $ph, $status, $reason, (int) $o['amount'], substr((string) $o['provider_ref'], 0, 100), LicenseTexts::lang($lang), time()]);
            });
        } catch (ApiException $e) { throw $e; }
        catch (\Throwable $e) {
            if ($this->db->one("SELECT seq FROM $t WHERE order_seq = ?", [$seq])) throw new ApiException('wd_pending', 409); // gleichzeitiger zweiter Klick
            error_log('terminsuche withdrawal: ' . $e->getMessage());
            throw new ApiException('wd_unavailable', 503);
        }
        $row = $this->db->one("SELECT * FROM $t WHERE order_seq = ?", [$seq]);
        $this->svc->log($licSeq, $seq, 'wd_request', 'customer', ['number' => $o['number'], 'status' => $row['status'], 'reason' => $row['reason'], 'amount' => $o['amount']]);
        $note = $prior && !empty($prior['seq']) ? ['prior' => $prior, 'by' => $hitBy] : ($hitBy === 'no_email' ? ['prior' => null, 'by' => 'no_email'] : null);
        if ($row['status'] === 'review') { $this->mails($row, $o, $lic, 'review', $note, ''); return ['result' => 'review', 'amount' => (int) $o['amount'], 'number' => (string) $o['number']]; }
        $res = $this->settle($row, $o, $lic, 'customer', $note);
        return ['result' => $res, 'amount' => (int) $o['amount'], 'number' => (string) $o['number']];
    }

    /** Payrexx-Transaktionsnummer der Zahlung (nur rein numerische Belegnummer; ältere Einträge «gwNN» u. Ä. gelten als nicht automatisch erstattbar) */
    private static function txId(array $o): int
    {
        $r = (string) ($o['provider_ref'] ?? '');
        return preg_match('/\A[0-9]{1,15}\z/D', $r) === 1 ? (int) $r : 0;
    }

    /**
     * Rückerstattung ausführen (Zeile steht auf «processing» oder «manual»): automatisch per API, sonst manuell. Beendet die Lizenz in jedem Fall
     * (der Anspruch steht fest). @return string refunded | manual
     */
    private function settle(array $row, array $o, array $lic, string $actor, ?array $note): string
    {
        $t = $this->db->t('withdrawals'); $seq = (int) $row['seq']; $err = '';
        $result = 'manual';
        if ($row['status'] === 'processing') {
            $px = $this->px(); $tx = self::txId($o);
            try {
                if ($px === null || $tx < 1) throw new \RuntimeException('keine automatische Rückerstattung möglich');
                $r = $px->refund($tx, (int) $o['amount'], (string) $o['number']);
                if ($r['state'] === 'failed') { $err = 'Payrexx hat die Rückerstattung abgelehnt (sicher nichts erstattet).'; }
                else { $result = 'refunded'; $err = $r['state'] === 'pending' ? 'Payrexx bearbeitet die Rückerstattung noch (Status «refund_pending»).' : ($r['state'] === 'already' ? 'Die Zahlung war bei Payrexx bereits zurückerstattet.' : ''); }
            } catch (\Throwable $e) {
                error_log('terminsuche withdrawal refund: ' . $e->getMessage());
                $err = 'AUSGANG UNKLAR – ' . substr($e->getMessage(), 0, 150) . ' – im Payrexx-Dashboard prüfen, NICHT doppelt erstatten.';
            }
        } else { $err = $row['reason'] === 'no_auto' ? 'Automatische Rückerstattung nicht möglich oder ausgeschaltet.' : (string) $row['note']; }
        $now = time();
        $this->db->exec("UPDATE $t SET status = ?, note = ?, refund_ref = ?, decided_at = ?, decided_by = ? WHERE seq = ?",
            [$result, mb_substr($err, 0, 255), $result === 'refunded' ? 'payrexx:' . self::txId($o) : '', $now, $actor, $seq]);
        $this->endLicense((int) $row['license_seq'], $actor, (string) $o['number']);
        $this->svc->log((int) $row['license_seq'], (int) $o['seq'], $result === 'refunded' ? 'wd_refunded' : 'wd_manual', $actor, ['number' => $o['number'], 'amount' => $o['amount'], 'note' => mb_substr($err, 0, 200)]);
        $row['status'] = $result; $row['note'] = $err;
        $this->mails($row, $o, $lic, $result === 'refunded' ? 'ok' : 'manual', $note, $err);
        return $result;
    }

    /** Lizenz beenden: gesperrt (auch die Kulanzfrist endet), keine Verlängerung, Zahlungsmittel-Verknüpfung entfernt, offene Rechnungen zurückgezogen */
    private function endLicense(int $licSeq, string $actor, string $number): void
    {
        $l = $this->db->t('licenses'); $o = $this->db->t('orders'); $now = time();
        $this->db->exec("UPDATE $l SET status = 'blocked', auto_renew = 0, valid_until = ?, updated_at = ? WHERE seq = ?", [$now, $now, $licSeq]);
        try { $this->db->exec("UPDATE $l SET pay_token = '', pay_token_at = 0 WHERE seq = ?", [$licSeq]); } catch (\Throwable) { /* Spalte fehlt vor 2.119.0 */ }
        $this->db->exec("UPDATE $o SET status = 'cancelled' WHERE license_seq = ? AND status = 'open'", [$licSeq]);
        $this->svc->log($licSeq, null, 'withdrawn', $actor, ['number' => $number]);
    }

    // ---------------------------------------------------------------- Entscheid im Backend
    /** Freigabe: Rückerstattung ausführen (wie im sauberen Fall). @return array{ok:bool,code:string,result?:string} */
    public function approve(int $seq, string $actor): array
    {
        $t = $this->db->t('withdrawals'); $row = $this->db->one("SELECT * FROM $t WHERE seq = ?", [$seq]);
        if (!$row) return ['ok' => false, 'code' => 'unknown'];
        if ($row['status'] !== 'review') return ['ok' => false, 'code' => 'state'];
        $o = $this->svc->order((int) $row['order_seq']); $lic = $this->licRow((int) $row['license_seq']);
        if (!$o || !$lic) return ['ok' => false, 'code' => 'unknown'];
        $auto = $this->autoOn() && $this->px() !== null && self::txId($o) > 0 && (string) $o['provider'] === 'payrexx';
        $n = $this->db->exec("UPDATE $t SET status = ? WHERE seq = ? AND status = 'review'", [$auto ? 'processing' : 'manual', $seq]);
        if ($n < 1) return ['ok' => false, 'code' => 'busy'];
        $row['status'] = $auto ? 'processing' : 'manual'; $row['reason'] = $auto ? $row['reason'] : 'no_auto';
        return ['ok' => true, 'code' => 'ok', 'result' => $this->settle($row, $o, $lic, $actor, null)];
    }

    /** Ablehnung (Missbrauchsverdacht o. Ä.): Lizenz läuft weiter, Kundschaft wird informiert. */
    public function reject(int $seq, string $actor, string $reason): array
    {
        $t = $this->db->t('withdrawals'); $row = $this->db->one("SELECT * FROM $t WHERE seq = ?", [$seq]);
        if (!$row) return ['ok' => false, 'code' => 'unknown'];
        $n = $this->db->exec("UPDATE $t SET status = 'rejected', note = ?, decided_at = ?, decided_by = ? WHERE seq = ? AND status = 'review'", [mb_substr($reason, 0, 255), time(), $actor, $seq]);
        if ($n < 1) return ['ok' => false, 'code' => 'state'];
        $o = $this->svc->order((int) $row['order_seq']); $lic = $this->licRow((int) $row['license_seq']);
        $this->svc->log((int) $row['license_seq'], (int) $row['order_seq'], 'wd_rejected', $actor, ['number' => $row['order_number'], 'note' => mb_substr($reason, 0, 200)]);
        $mailed = false;
        if ($o && $lic) { $row['status'] = 'rejected'; $mailed = $this->mails($row, $o, $lic, 'rejected', null, $reason, false); }
        return ['ok' => true, 'code' => 'ok', 'mailed' => $mailed];
    }

    /** Manuell bei Payrexx erstattet (Status «manual» → «refunded») */
    public function markRefunded(int $seq, string $actor, string $ref): bool
    {
        $t = $this->db->t('withdrawals');
        $n = $this->db->exec("UPDATE $t SET status = 'refunded', refund_ref = ?, decided_at = ?, decided_by = ? WHERE seq = ? AND status = 'manual'", [mb_substr($ref !== '' ? $ref : 'manuell', 0, 100), time(), $actor, $seq]);
        if ($n > 0) { $r = $this->db->one("SELECT license_seq, order_number FROM $t WHERE seq = ?", [$seq]); if ($r) $this->svc->log((int) $r['license_seq'], null, 'wd_refunded', $actor, ['number' => $r['order_number'], 'note' => 'manuell erstattet ' . mb_substr($ref, 0, 100)]); }
        return $n > 0;
    }

    /** Einträge fürs Backend (offene zuerst) */
    public function list(string $filter = 'open', int $limit = 100): array
    {
        $t = $this->db->t('withdrawals');
        $where = $filter === 'open' ? "status IN ('review', 'processing', 'manual')" : '1=1';
        $out = [];
        foreach ($this->db->all("SELECT * FROM $t WHERE $where ORDER BY (status IN ('review', 'processing', 'manual')) DESC, seq DESC LIMIT " . max(1, min(500, $limit))) as $r) {
            $r['order'] = $this->svc->order((int) $r['order_seq']);
            $r['lic'] = $this->licRow((int) $r['license_seq']);
            $out[] = $r;
        }
        return $out;
    }
    public function openCount(): int
    {
        try { return (int) ($this->db->one('SELECT COUNT(*) AS n FROM ' . $this->db->t('withdrawals') . " WHERE status IN ('review', 'processing', 'manual')")['n'] ?? 0); }
        catch (\Throwable) { return 0; }
    }

    /** Stand für die Anzeige beim Kunden (öffentlich, ohne Zahlungsdaten) */
    public function publicState(array $lic): array
    {
        $el = $this->eligibility($lic);
        $out = ['available' => $el['code'] !== 'unavailable', 'eligible' => $el['ok'], 'code' => $el['code']];
        if ($el['ok']) { $out['until'] = $el['until']; $out['amount'] = $el['amount']; }
        elseif (isset($el['until'])) $out['until'] = $el['until'];
        if (isset($el['status'])) { $out['status'] = $el['status']; $out['at'] = $el['at']; }
        return $out;
    }

    // ---------------------------------------------------------------- Aufbewahrung und Löschung (seit 2.136.1)
    /** Aufbewahrungsfrist des Registers in Jahren (Option «withdraw_keep_years», Standard 10 = Aufbewahrungspflicht für Geschäftsunterlagen, Art. 958f OR) */
    public function keepYears(): int { $y = (int) ($this->o['withdrawKeepYears'] ?? 10); return $y >= 1 && $y <= 30 ? $y : 10; }

    /** Stichtag: Abgeschlossene Einträge, deren Entscheid (sonst Eingang) vor diesem Zeitpunkt liegt, sind abgelaufen */
    public function cutoff(?int $now = null): int { return ($now ?? time()) - $this->keepYears() * 365 * 86400; }

    /** Abgelaufen = Entscheid (sonst Eingang) vor dem Stichtag. Ohne CASE, damit der Vergleich mit Spaltenaffinität auf MySQL und SQLite gleich rechnet (zwei Parameter: Stichtag, Stichtag). */
    private const EXPIRED_SQL = "status IN ('refunded', 'rejected') AND ((decided_at > 0 AND decided_at < ?) OR (decided_at = 0 AND created_at < ?))";

    /** Anzahl abgelaufener, abgeschlossener Einträge (für die Anzeige im Backend) */
    public function expiredCount(?int $now = null): int
    {
        try { return (int) ($this->db->one('SELECT COUNT(*) AS n FROM ' . $this->db->t('withdrawals') . ' WHERE ' . self::EXPIRED_SQL, [$this->cutoff($now), $this->cutoff($now)])['n'] ?? 0); }
        catch (\Throwable) { return 0; }
    }

    /**
     * Abgelaufene Einträge endgültig löschen (Hashes, Beträge, Zahlungsreferenz). NUR abgeschlossene Fälle (zurückerstattet/abgelehnt); Fälle in Prüfung,
     * laufend oder «manuell» bleiben immer erhalten. Je gelöschtem Eintrag ein Journal-Eintrag «wd_purged» (nur Bestellnummer, keine Personendaten).
     * Ohne $force läuft die Löschung höchstens einmal je 20 Stunden (Aufruf aus dem Abrechnungslauf). Bestellungen, Rechnungen, Lizenzen und das Journal
     * bleiben unberührt. @return int Anzahl gelöschter Einträge
     */
    public function purgeExpired(?int $now = null, int $limit = 200, bool $force = false, string $actor = 'system'): int
    {
        $now ??= time(); $t = $this->db->t('withdrawals'); $m = $this->db->t('meta');
        try {
            if (!$force) {
                $last = $this->db->one("SELECT v FROM $m WHERE k = ?", ['wd_purge_at']);
                if ($last && (int) $last['v'] > $now - 20 * 3600) return 0;
            }
            $rows = $this->db->all("SELECT seq, license_seq, order_seq, order_number FROM $t WHERE " . self::EXPIRED_SQL . ' ORDER BY seq ASC LIMIT ' . max(1, min(1000, $limit)), [$this->cutoff($now), $this->cutoff($now)]);
            $n = 0;
            foreach ($rows as $r) {
                $d = $this->db->exec("DELETE FROM $t WHERE seq = ? AND status IN ('refunded', 'rejected')", [(int) $r['seq']]);
                if ($d > 0) { $n++; $this->svc->log((int) $r['license_seq'], (int) $r['order_seq'], 'wd_purged', $actor, ['number' => $r['order_number'], 'years' => $this->keepYears()]); }
            }
            if ($this->db->exec("UPDATE $m SET v = ? WHERE k = ?", [(string) $now, 'wd_purge_at']) < 1) { try { $this->db->exec("INSERT INTO $m (k, v) VALUES (?, ?)", ['wd_purge_at', (string) $now]); } catch (\Throwable) { /* gleichzeitig angelegt */ } }
            return $n;
        } catch (\Throwable $e) {
            error_log('terminsuche withdrawal purge: ' . $e->getMessage());
            return 0;
        }
    }

    /**
     * Einen abgeschlossenen Eintrag von Hand löschen (Backend; z. B. auf Wunsch der betroffenen Person). Offene Fälle (Prüfung, läuft, manuell) lassen sich
     * nicht löschen. Folge: Die Einmaligkeit des Widerrufs für diese E-Mail-Adresse bzw. dieses Zahlungsmittel wird nicht mehr erkannt.
     * @return array{ok:bool,code:string} code: ok | unknown | open
     */
    public function delete(int $seq, string $actor): array
    {
        $t = $this->db->t('withdrawals'); $r = $this->db->one("SELECT seq, license_seq, order_seq, order_number, status FROM $t WHERE seq = ?", [$seq]);
        if (!$r) return ['ok' => false, 'code' => 'unknown'];
        if (!in_array($r['status'], ['refunded', 'rejected'], true)) return ['ok' => false, 'code' => 'open'];
        if ($this->db->exec("DELETE FROM $t WHERE seq = ? AND status IN ('refunded', 'rejected')", [$seq]) < 1) return ['ok' => false, 'code' => 'open'];
        $this->svc->log((int) $r['license_seq'], (int) $r['order_seq'], 'wd_deleted', $actor, ['number' => $r['order_number'], 'status' => $r['status']]);
        return ['ok' => true, 'code' => 'ok'];
    }

    private function licRow(int $seq): ?array
    {
        $r = $this->db->one('SELECT * FROM ' . $this->db->t('licenses') . ' WHERE seq = ?', [$seq]);
        if (!$r) return null;
        $r['billing'] = json_decode((string) $r['billing'], true) ?: [];
        return $r;
    }

    // ---------------------------------------------------------------- Mails
    private const MAIL = [
        'de' => [
            'ok' => ['Dein Widerruf ist eingegangen (Bestellung {n})', "Hallo {name}\n\nDein Widerruf der Bestellung {n} ist bei uns eingegangen und wurde angenommen. Der Betrag von CHF {amount} wird über Payrexx auf dein ursprüngliches Zahlungsmittel zurückerstattet. Je nach Bank bzw. Kartenherausgeber dauert die Gutschrift einige Tage.\n\nDeine Lizenz ({plan}) ist ab sofort beendet und wird nicht verlängert. Alle Umfragen und Daten bleiben unverändert erhalten; Premium-Funktionen stehen nicht mehr zur Verfügung.\n\nBei Fragen erreichst du uns unter kontakt@terminsuche.ch.\n\nFreundliche Grüsse\nterminsuche.ch"],
            'manual' => ['Dein Widerruf ist eingegangen (Bestellung {n})', "Hallo {name}\n\nDein Widerruf der Bestellung {n} ist bei uns eingegangen. Die Rückerstattung von CHF {amount} auf dein ursprüngliches Zahlungsmittel veranlassen wir von Hand; das kann 2–3 Werktage dauern.\n\nDeine Lizenz ({plan}) ist ab sofort beendet und wird nicht verlängert. Alle Umfragen und Daten bleiben unverändert erhalten; Premium-Funktionen stehen nicht mehr zur Verfügung.\n\nBei Fragen erreichst du uns unter kontakt@terminsuche.ch.\n\nFreundliche Grüsse\nterminsuche.ch"],
            'review' => ['Dein Widerruf wird geprüft (Bestellung {n})', "Hallo {name}\n\nDein Widerruf der Bestellung {n} ist bei uns eingegangen. Weil für diese E-Mail-Adresse oder dieses Zahlungsmittel bereits ein Widerruf vorliegt, prüfen wir ihn von Hand. Die Freigabe kann 2–3 Werktage dauern. Bis zu unserem Entscheid läuft deine Lizenz ({plan}) unverändert weiter.\n\nWir melden uns per E-Mail mit dem Entscheid.\n\nFreundliche Grüsse\nterminsuche.ch"],
            'rejected' => ['Dein Widerruf wurde nicht angenommen (Bestellung {n})', "Hallo {name}\n\nWir haben deinen Widerruf der Bestellung {n} geprüft und können ihn leider nicht annehmen. Die Betreiberin behält sich bei Verdacht auf Missbrauch vor, den Widerruf zu verweigern.\n\n{reason}Deine Lizenz ({plan}) läuft unverändert weiter.\n\nBei Fragen erreichst du uns unter kontakt@terminsuche.ch.\n\nFreundliche Grüsse\nterminsuche.ch"],
        ],
        'fr' => [
            'ok' => ['Ta rétractation est enregistrée (commande {n})', "Bonjour {name}\n\nTa rétractation de la commande {n} nous est parvenue et a été acceptée. Le montant de CHF {amount} est remboursé via Payrexx sur ton moyen de paiement d'origine. Selon ta banque ou l'émetteur de ta carte, le crédit peut prendre quelques jours.\n\nTa licence ({plan}) est terminée dès maintenant et ne sera pas renouvelée. Tous tes sondages et données restent inchangés ; les fonctions Premium ne sont plus disponibles.\n\nPour toute question : kontakt@terminsuche.ch.\n\nCordialement\nterminsuche.ch"],
            'manual' => ['Ta rétractation est enregistrée (commande {n})', "Bonjour {name}\n\nTa rétractation de la commande {n} nous est parvenue. Nous déclenchons à la main le remboursement de CHF {amount} sur ton moyen de paiement d'origine ; cela peut prendre 2 à 3 jours ouvrables.\n\nTa licence ({plan}) est terminée dès maintenant et ne sera pas renouvelée. Tous tes sondages et données restent inchangés ; les fonctions Premium ne sont plus disponibles.\n\nPour toute question : kontakt@terminsuche.ch.\n\nCordialement\nterminsuche.ch"],
            'review' => ['Ta rétractation est en cours d\'examen (commande {n})', "Bonjour {name}\n\nTa rétractation de la commande {n} nous est parvenue. Comme une rétractation existe déjà pour cette adresse e-mail ou ce moyen de paiement, nous l'examinons à la main. La validation peut prendre 2 à 3 jours ouvrables. Jusqu'à notre décision, ta licence ({plan}) continue sans changement.\n\nNous te répondrons par e-mail avec la décision.\n\nCordialement\nterminsuche.ch"],
            'rejected' => ['Ta rétractation n\'a pas été acceptée (commande {n})', "Bonjour {name}\n\nNous avons examiné ta rétractation de la commande {n} et ne pouvons malheureusement pas l'accepter. En cas de soupçon d'abus, l'exploitante se réserve le droit de refuser la rétractation.\n\n{reason}Ta licence ({plan}) continue sans changement.\n\nPour toute question : kontakt@terminsuche.ch.\n\nCordialement\nterminsuche.ch"],
        ],
        'it' => [
            'ok' => ['La tua revoca è stata ricevuta (ordine {n})', "Ciao {name}\n\nLa tua revoca dell'ordine {n} ci è arrivata ed è stata accettata. L'importo di CHF {amount} viene rimborsato tramite Payrexx sul tuo mezzo di pagamento originale. A seconda della banca o dell'emittente della carta, l'accredito può richiedere alcuni giorni.\n\nLa tua licenza ({plan}) termina subito e non verrà rinnovata. Tutti i sondaggi e i dati restano invariati; le funzioni Premium non sono più disponibili.\n\nPer domande: kontakt@terminsuche.ch.\n\nCordiali saluti\nterminsuche.ch"],
            'manual' => ['La tua revoca è stata ricevuta (ordine {n})', "Ciao {name}\n\nLa tua revoca dell'ordine {n} ci è arrivata. Avviamo a mano il rimborso di CHF {amount} sul tuo mezzo di pagamento originale; può richiedere 2–3 giorni lavorativi.\n\nLa tua licenza ({plan}) termina subito e non verrà rinnovata. Tutti i sondaggi e i dati restano invariati; le funzioni Premium non sono più disponibili.\n\nPer domande: kontakt@terminsuche.ch.\n\nCordiali saluti\nterminsuche.ch"],
            'review' => ['La tua revoca è in esame (ordine {n})', "Ciao {name}\n\nLa tua revoca dell'ordine {n} ci è arrivata. Poiché per questo indirizzo e-mail o mezzo di pagamento esiste già una revoca, la esaminiamo a mano. L'approvazione può richiedere 2–3 giorni lavorativi. Fino alla nostra decisione la tua licenza ({plan}) continua invariata.\n\nTi risponderemo via e-mail con la decisione.\n\nCordiali saluti\nterminsuche.ch"],
            'rejected' => ['La tua revoca non è stata accettata (ordine {n})', "Ciao {name}\n\nAbbiamo esaminato la tua revoca dell'ordine {n} e purtroppo non possiamo accettarla. In caso di sospetto di abuso, la gestrice si riserva il diritto di rifiutare la revoca.\n\n{reason}La tua licenza ({plan}) continua invariata.\n\nPer domande: kontakt@terminsuche.ch.\n\nCordiali saluti\nterminsuche.ch"],
        ],
        'en' => [
            'ok' => ['Your withdrawal has been received (order {n})', "Hello {name}\n\nWe have received your withdrawal of order {n} and accepted it. The amount of CHF {amount} is being refunded via Payrexx to your original payment method. Depending on your bank or card issuer, the credit can take a few days.\n\nYour licence ({plan}) ends now and will not be renewed. All your surveys and data remain unchanged; Premium features are no longer available.\n\nQuestions? kontakt@terminsuche.ch.\n\nKind regards\nterminsuche.ch"],
            'manual' => ['Your withdrawal has been received (order {n})', "Hello {name}\n\nWe have received your withdrawal of order {n}. We are arranging the refund of CHF {amount} to your original payment method by hand; this can take 2–3 working days.\n\nYour licence ({plan}) ends now and will not be renewed. All your surveys and data remain unchanged; Premium features are no longer available.\n\nQuestions? kontakt@terminsuche.ch.\n\nKind regards\nterminsuche.ch"],
            'review' => ['Your withdrawal is under review (order {n})', "Hello {name}\n\nWe have received your withdrawal of order {n}. Because a withdrawal already exists for this e-mail address or payment method, we are reviewing it by hand. Approval can take 2–3 working days. Until we decide, your licence ({plan}) continues unchanged.\n\nWe will email you our decision.\n\nKind regards\nterminsuche.ch"],
            'rejected' => ['Your withdrawal was not accepted (order {n})', "Hello {name}\n\nWe have reviewed your withdrawal of order {n} and unfortunately cannot accept it. If abuse is suspected, the operator reserves the right to refuse a withdrawal.\n\n{reason}Your licence ({plan}) continues unchanged.\n\nQuestions? kontakt@terminsuche.ch.\n\nKind regards\nterminsuche.ch"],
        ],
    ];

    private static function chf(int $cents): string { return number_format($cents / 100, 2, '.', "'"); }
    private static function dt(int $ts): string { return $ts > 0 ? (new \DateTimeImmutable('@' . $ts))->setTimezone(new \DateTimeZone('Europe/Zurich'))->format('d.m.Y H:i') : '–'; }

    /**
     * Mails zum Widerruf. kind: ok | manual | review | rejected. An die Kundschaft (in ihrer Sprache) und – ausser bei «rejected» – als Mail mit
     * Wichtigkeit «hoch» an den Betreiber (alle Angaben für die Rückerstattung bei Payrexx; nie der Lizenzschlüssel). @return bool Kundenmail versendet
     */
    private function mails(array $row, array $o, array $lic, string $kind, ?array $note, string $detail, bool $toOperator = true): bool
    {
        $b = (array) ($o['billing'] ?? []); $lang = LicenseTexts::lang((string) ($row['lang'] ?? 'de'));
        $to = (string) ($b['email'] ?? ($lic['billing']['email'] ?? ''));
        $plan = LicenseTexts::planName($lang, (string) $o['plan'], (string) $o['period']);
        $mailed = false;
        if ($this->mailer && FormApi::validEmail($to)) {
            [$subj, $body] = self::MAIL[$lang][$kind];
            $reason = $kind === 'rejected' && trim($detail) !== '' ? trim($detail) . "\n\n" : '';
            $rep = ['{n}' => (string) $o['number'], '{name}' => (string) (LicenseService::customerName($b) ?: $to), '{amount}' => self::chf((int) $o['amount']), '{plan}' => $plan, '{reason}' => $reason];
            $mailed = MailHtml::send($this->mailer, $to, strtr($subj, $rep), strtr($body, $rep), $lang, 'wd_' . $kind);
        }
        if (!$toOperator || !$this->mailer) return $mailed;
        $head = ['ok' => 'ERLEDIGT – automatisch zurückerstattet (zur Kenntnis; Rückerstattung im Payrexx-Dashboard kurz prüfen)',
                 'manual' => 'AKTION NÖTIG – BITTE MANUELL BEI PAYREXX ZURÜCKERSTATTEN (danach im Backend «Als erstattet markieren»)',
                 'review' => 'AKTION NÖTIG – FRÜHERER WIDERRUF ERKANNT: manuell prüfen (Freigeben oder Ablehnen im Backend; Lizenz läuft bis zum Entscheid weiter)'][$kind];
        $subjOp = ['ok' => '[Widerruf] Erledigt', 'manual' => '[WICHTIG] Widerruf: manuell zurückerstatten', 'review' => '[WICHTIG] Widerruf: Prüfung nötig'][$kind] . ' – Bestellung ' . $o['number'] . ', CHF ' . self::chf((int) $o['amount']);
        $addr = trim(($b['street'] ?? '') . ' ' . ($b['nr'] ?? '') . ', ' . ($b['zip'] ?? '') . ' ' . ($b['city'] ?? '') . ' ' . ($b['country'] ?? ''), " ,");
        $L = [$head, '',
            'ZAHLUNG (für die Rückerstattung bei Payrexx)',
            'Bestellnummer / Referenz: ' . $o['number'],
            'Betrag: CHF ' . self::chf((int) $o['amount']) . ($o['vat_rate'] !== '0' && $o['vat_rate'] !== '' ? ' (MWST ' . $o['vat_rate'] . ' %)' : ''),
            'Zahlungsanbieter: ' . $o['provider'],
            'Payrexx-Transaktion (belastet): ' . ((string) $o['provider_ref'] !== '' ? $o['provider_ref'] : '–'),
            'Payrexx-Transaktion Zahlungsmittel (Token): ' . ((string) ($lic['pay_token'] ?? '') !== '' ? $lic['pay_token'] : '– (nach Widerruf entfernt oder nie gespeichert)'),
            'Bezahlt am: ' . self::dt((int) $o['paid_at']) . ' · Widerrufsfrist bis: ' . self::dt((int) $o['paid_at'] + self::DAYS * 86400),
            'Widerruf erklärt am: ' . self::dt((int) $row['created_at']),
            '',
            'BESTELLUNG',
            'Plan: ' . LicenseTexts::planName('de', (string) $o['plan'], (string) $o['period']) . ' · Konten: ' . (int) $o['seats'] . ' · Laufzeit bis: ' . self::dt((int) $o['period_to']),
            'Lizenz-Nr.: ' . (int) $row['license_seq'] . ' · Schlüssel-Hash (8 Zeichen): ' . substr((string) ($lic['key_hash'] ?? ''), 0, 8) . ' · Sprache: ' . $row['lang'],
            '',
            'KUNDE',
            'Name: ' . (LicenseService::customerName($b) ?: '–'),
            'E-Mail: ' . ($to !== '' ? $to : '–'),
            'Adresse: ' . ($addr !== '' ? $addr : '–'),
            '',
            'ABGLEICH',
        ];
        if ($note && ($note['by'] ?? '') === 'no_email') $L[] = 'Keine gültige E-Mail-Adresse bei der Bestellung hinterlegt: Abgleich nicht möglich → Prüfung.';
        elseif ($note && !empty($note['prior'])) { $p = $note['prior']; $L[] = 'FRÜHERER WIDERRUF ERKANNT über ' . ($note['by'] === 'email' ? 'die E-Mail-Adresse' : 'das Zahlungsmittel') . ': Widerruf Nr. ' . (int) $p['seq'] . ' (Bestellung ' . $p['order_number'] . ', Lizenz ' . (int) $p['license_seq'] . ', Status ' . $p['status'] . ', ' . self::dt((int) $p['created_at']) . ').'; }
        else $L[] = 'Kein früherer Widerruf zu dieser E-Mail-Adresse' . ((string) $row['pay_hash'] !== '' ? ' bzw. diesem Zahlungsmittel' : ' (Zahlungsmittel: von Payrexx kein Merkmal gemeldet, nur E-Mail abgeglichen)') . '.';
        $L[] = '';
        if ($kind !== 'review') { $L[] = 'ERGEBNIS'; $L[] = $kind === 'ok' ? 'Rückerstattung bei Payrexx ausgelöst' . ($detail !== '' ? ' – ' . $detail : '.') : ($detail !== '' ? $detail : 'Rückerstattung manuell auslösen.'); $L[] = 'Lizenz ist beendet (gesperrt, keine Verlängerung, Zahlungsmittel entfernt).'; $L[] = ''; }
        $L[] = 'Kundenmail: ' . ($mailed ? 'versendet.' : 'NICHT versendet – bitte Kunden selbst informieren.');
        $base = rtrim((string) ($this->o['baseUrl'] ?? ''), '/');
        if ($base !== '') $L[] = 'Backend: ' . $base . '/administrator/index.php?option=com_terminsuche&view=orders&filter=withdrawals';
        MailHtml::sendPriority($this->mailer, $this->operator(), $subjOp, implode("\n", $L), 'op_' . $kind);
        return $mailed;
    }
}
