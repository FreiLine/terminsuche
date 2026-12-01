<?php
/**
 * terminsuche – API der Umfragen und Konten (Datenbank-Version von f/api.php).
 *
 * BACKWARD COMPATIBILITY: Aktionen, Feldnamen, Antwortformate, Fehlercodes und Grenzwerte sind
 * identisch mit f/api.php (API-Vertrag). Zero-Knowledge unverändert:
 *  - Formular-Blob: AES-256-GCM, Schlüssel nur im URL-Fragment
 *  - Antworten: hybrid verschlüsselt (ECDH P-256 + AES-256-GCM) für die erstellende Person
 *  - Konten: Server kennt nur Salt, password_hash() der abgeleiteten Prüfwerte und den
 *    verschlüsselten Tresor. Kontoschlüssel = HMAC(Benutzername/E-Mail) – kein Klartext.
 * Unterschiede: Speicherung in der Datenbank; alte Dateien werden beim ersten Zugriff übernommen.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

final class FormApi
{
    public const DEFAULT_DAYS      = 180;
    public const ALLOWED_DAYS      = [7, 30, 90, 180, 365, 548, 730];
    /** Seit 2.28.0 (Premium): längere Aufbewahrung (3, 5, 10 Jahre) nur mit aktivem Lizenzschlüssel (Feld «licenseKey»). Bestehende Werte unverändert. */
    public const PRO_DAYS = [1095, 1825, 3650];
    public const MAX_FORM_BLOB     = 4_000_000;
    public const MAX_RESPONSE_BLOB = 131_072;
    public const MAX_PUB_BLOB      = 12_000; // Seit 2.16.0: anonyme Kopie der auswertbaren Antworten (optional)
    public const MAX_BODY          = 4_200_000;
    public const MAX_RESPONSES     = 5000;
    public const MAX_FORMS_TOTAL   = 20000;
    public const RATE_CREATE  = 10;
    public const RATE_RESPOND = 30;
    public const RATE_READ    = 120;
    public const RATE_ADMIN   = 60;
    public const MAX_VAULT     = 262_144;
    public const MAX_WRAPPED   = 200;
    public const MAX_ACCOUNTS  = 50000;
    public const RATE_ACC      = 30;
    public const RATE_REGISTER = 5;
    public const LOCK_AFTER    = 10;
    public const LOCK_SECONDS  = 900;
    public const ACC_IDLE_DAYS = 1095;
    public const MAIL_GAP        = 60;
    public const UNVERIFIED_FREE = 7 * 86400;
    public const RATE_MAIL       = 5;
    public const RATE_MAIL_DAY   = 20;   // seit 2.64.0: E-Mail-Änderungen (Bestätigungs-Mails) je Client und Tag
    /** Seit 2.100.0 (SICHERHEIT): Datenbudget (Bytes) je Client und Tag für NEUE Formulare, Antworten und Konten (wie TerminApi::BUDGET_DAY, eigener Zähler).
     *  Bestehende Formulare/Konten überschreiben (update, acc_save) wächst nicht und wird nicht gezählt. */
    public const BUDGET_DAY      = 100_000_000;
    /** Seit 2.112.0 (Missbrauchsbremse, «normal use»-Limit für Bilder): eigenes Tagesbudget (Bytes) je Client NUR für neue Umfrage-Blöcke, weil darin die Bilder
     *  (Header, Bildfragen, Logo) liegen. Der Server kann Bilder nicht erkennen (Zero-Knowledge) und zählt daher die Blockgrösse. Kostenlos 20 MB, mit aktivem
     *  Lizenzschlüssel (Feld «licenseKey», nur bei bestehender Premium-Lizenz wirksam) 500 MB. Antworten/Konten sind davon unberührt (zählen weiter nur in BUDGET_DAY). */
    public const CREATE_BUDGET_FREE_DAY = 20_000_000;
    public const CREATE_BUDGET_PRO_DAY  = 500_000_000;
    public const RATE_RESET_MAIL_DAY = 10; // seit 2.100.0: Reset-Mails je Client und Tag
    public const RESET_MAIL_ACC_DAY  = 5;  // seit 2.100.0: Reset-Mails je Konto und Tag
    public const DEL_MAIL_TTL        = 3600; // seit 2.140.0: Gültigkeit des Löschlinks (Sekunden)
    public const DEL_MAIL_ACC_DAY    = 3;  // seit 2.140.0: Lösch-Mails je Konto und Tag

    public array $headers = [];
    private Support $s;
    private ?array $body = null;

    /**
     * @param array{maxForms?:int,acceptNew?:bool,legacyDir?:string,legacyAccDir?:string,baseUrl?:string,mailer?:?Mailer,allowMail?:bool} $options
     */
    public function __construct(private Db $db, private Request $req, private array $options = [])
    {
        $this->s = new Support($db, $req);
    }

    /* ---------------------------------------------------------------- */
    public function handle(): array
    {
        $this->headers = TerminApi::securityHeaders((string) ($this->req->server['HTTP_HOST'] ?? ''));
        unset($this->headers['Access-Control-Allow-Origin'], $this->headers['Vary']); // f/api.php setzte keine CORS-Header
        try {
            if (random_int(1, 40) === 1) $this->cleanupExpired();
            if (random_int(1, 200) === 1) $this->cleanupAccounts();
            return match ($this->req->action) {
                'create' => $this->create(), 'get' => $this->get(), 'respond' => $this->respond(),
                'results' => $this->results(), 'close' => $this->close(), 'delete_response' => $this->deleteResponse(),
                'delete' => $this->delete(),
                'pubresults' => $this->pubResults(), // seit 2.16.0 (additiv): anonyme, mit dem Formularschlüssel verschlüsselte Auswertungs-Kopien
                'update' => $this->update(), // seit 2.8.0 (additiv): Formular-Block (z. B. Beschreibung) ersetzen
                'delete_responses' => $this->deleteResponses(), // seit 2.100.0 (additiv): mehrere Antworten löschen (unlesbare Antworten bereinigen)
                'acc_salt' => $this->accSaltAction(), 'acc_features' => $this->accFeatures(), 'acc_register' => $this->accRegister(),
                'acc_login' => $this->accLogin(), 'acc_save' => $this->accSave(), 'acc_password' => $this->accPassword(),
                'acc_recover' => $this->accRecover(), 'acc_reset' => $this->accReset(), 'acc_delete' => $this->accDelete(),
                'acc_verify' => $this->accVerify(), 'acc_key_mail' => $this->accKeyMail(),
                'acc_email_change' => $this->accEmailChange(), 'acc_email_confirm' => $this->accEmailConfirm(), // seit 2.64.0 (additiv): E-Mail-Adresse ändern
                'acc_mfa_verify' => $this->accMfaVerify(), 'acc_mfa_list' => $this->accMfaList(), 'acc_mfa_totp_begin' => $this->accMfaTotpBegin(),
                'acc_mfa_totp_add' => $this->accMfaTotpAdd(), 'acc_mfa_wa_begin' => $this->accMfaWaBegin(), 'acc_mfa_wa_add' => $this->accMfaWaAdd(),
                'acc_mfa_remove' => $this->accMfaRemove(), 'acc_mfa_backup' => $this->accMfaBackup(), // seit 2.54.0 (additiv): 2FA
                'acc_reset_mail' => $this->accResetMail(), // seit 2.13.0 (additiv): Komfort-Konto – Reset-Link per E-Mail
                'acc_del_mail' => $this->accDelMail(), 'acc_del_confirm' => $this->accDelConfirm(), // seit 2.140.0 (additiv): Konto per E-Mail-Bestätigung löschen
                // seit 2.144.0 (additiv): E-Mail-Adresse mit Code oder Link vom Server bestätigen (vor Kontoerstellung, Kauf und Beitritt per Code)
                'mv_send' => $this->mvSend(), 'mv_check' => $this->mvCheck(), 'mv_link' => $this->mvLink(), 'mv_status' => $this->mvStatus(), 'acc_mail_ok' => $this->accMailOk(),
                // seit 2.133.0 (additiv): Anmeldung mit Passkey ohne Passwort (PRF), Verwaltung der Passkeys
                'acc_pk_options' => $this->accPkOptions(), 'acc_pk_login' => $this->accPkLogin(),
                'acc_pk_begin' => $this->accPkBegin(), 'acc_pk_add' => $this->accPkAdd(), 'acc_pk_list' => $this->accPkList(),
                'acc_pk_rename' => $this->accPkRename(), 'acc_pk_remove' => $this->accPkRemove(), 'acc_pk_sync' => $this->accPkSync(),
                default => str_starts_with($this->req->action, 'org_') ? $this->orgAction() : throw new ApiException('unknown_action', 404), // seit 2.46.0 (additiv): Organisation
            };
        } catch (ApiException $e) {
            foreach ($e->headers as $k => $v) $this->headers[$k] = $v;
            return [$e->status, ['error' => $e->errorCode] + $e->extra];
        }
    }

    /* --- Organisation (seit 2.46.0) – Logik in OrgStore; hier nur Konto-Nachweis und Weiterleitung --- */
    public const RATE_ORG = 90;
    // Seit 2.46.2 (additiv): Missbrauchsgrenzen
    public const RATE_CREATE_DAY   = 150;  // neue Formulare je Client und Tag (Speicher-Flut)
    public const RATE_REGISTER_DAY = 20;   // neue Konten je Client und Tag
    public const RATE_MISS         = 30;   // Fehlzugriffe (unbekannte ID) je Client und Minute
    public const RATE_ACC_FAIL     = 15;   // fehlgeschlagene Anmeldungen/Nachweise je Client und Minute (über alle Konten)
    public const RATE_RESPOND_FORM = 120;  // Antworten je Formular und Minute (alle Clients zusammen)
    public const RATE_RESPOND_IP_FORM = 120; // Antworten je Client und Formular und Stunde
    private function orgStore(): OrgStore
    {
        $lic = $this->options['licenses'] ?? null;
        if (!$lic instanceof LicenseService) throw new ApiException('org_unavailable', 503);
        return new OrgStore($this->db, $lic);
    }
    private function orgAction(): array
    {
        $b = $this->post('org', self::RATE_ORG);
        $user = $this->userFromBody($b);
        $auth = self::b64field($b, 'auth', 40, 50);
        // Konto-Nachweis wie bei acc_save (Fehlversuche zählen, Sperre nach LOCK_AFTER)
        $mfaOn = false;
        // Seit 2.133.0: Eine Sitzung aus der Anmeldung mit Passkey (Gerätebestätigung) gilt als Zwei-Faktor-Anmeldung – auch für die Pflicht-2FA der Organisation.
        // Seit 2.144.0: Beitritt per Code nur mit vom Server bestätigter Adresse (Konten mit E-Mail). Ein gültiger «mailProof» im Aufruf holt das nach.
        $needMail = $this->req->action === 'org_join_request' && self::validEmail($user) && $this->mvActive();
        $proof = Support::str($b, 'mailProof');
        $this->accountOp($user, function (array &$acc) use ($auth, &$mfaOn, $needMail, $user, $proof) {
            if ($e = $this->verifyAuth($acc, 'pwHash', $auth)) return $e;
            $mfaOn = Mfa::enabled($acc) || $this->pkSession($acc);
            if ($needMail && empty($acc['mailOk'])) {
                if (!$this->mvProofOk($user, $proof)) return 'mail_unverified';
                $acc['mailOk'] = time(); $acc['verified'] = true;
            }
            return ['ok' => true];
        });
        $acc = $this->accKey($user);
        $st = $this->orgStore();
        // Seit 2.68.0 (additiv): «orgSel» = Organisation, auf die sich die Aktion bezieht (Konto mit mehreren Organisationen). Fehlt sie, gilt die älteste Mitgliedschaft.
        if (!\in_array($this->req->action, ['org_join', 'org_invite_info', 'org_join_info', 'org_join_request', 'org_join_withdraw'], true)) $st->select(Support::str($b, 'orgSel'));
        // Seit 2.54.0: Verlangt die Organisation 2FA, bleibt Konten ohne 2FA nur der Status sowie das Einrichten der 2FA erlaubt.
        $need = $st->requiresMfa($acc) && !$mfaOn;
        if ($need && !\in_array($this->req->action, ['org_state', 'org_join', 'org_invite_info', 'org_join_info', 'org_join_request', 'org_join_withdraw'], true)) throw new ApiException('mfa_org_required', 403);
        $str = static fn (string $k) => Support::str($b, $k);
        $list = static fn (string $k) => \is_array($b[$k] ?? null) ? $b[$k] : [];
        switch ($this->req->action) {
            case 'org_state':       return [200, $st->state($acc, $need)];
            case 'org_pro':         if (!$st->licenseActive($acc)) throw new ApiException('license_inactive', 402); return [200, ['pro' => $this->s->proIssue()]]; // seit 2.67.9: Nachweis für Dateianhang
            case 'org_mfa_reset':   return [200, $this->orgMfaReset($st, $acc, $mfaOn, $str('member'))];
            case 'org_pk_set':      $st->setPkDenied($acc, ($b['deny'] ?? false) === true); return [200, ['ok' => true]]; // seit 2.134.0: Passkey-Anmeldung ohne Passwort erlauben/verbieten (nur Org-Admin)
            case 'org_mfa_set':     $st->setMfaRequired($acc, ($b['on'] ?? false) === true, $mfaOn); return [200, ['ok' => true]];
            case 'org_create':      return [201, $st->create($acc, $str('licenseKey'), $str('vault'), $str('pub'), $str('adminCode'))]; // seit 2.128.0: Verwaltungscode Pflicht
            case 'org_save':        return [200, $st->saveOrg($acc, (int) ($b['rev'] ?? 0), $str('vault'))];
            case 'org_delete':      $st->deleteOrg($acc); return [200, ['ok' => true]];
            case 'org_team_create': return [201, $st->teamCreate($acc, $str('vault'), $str('wrapped'))];
            case 'org_team_save':   return [200, $st->teamSave($acc, $str('team'), (int) ($b['rev'] ?? 0), $str('vault'))];
            case 'org_team_delete': $st->teamDelete($acc, $str('team')); return [200, ['ok' => true]];
            case 'org_team_set':    return [200, $st->teamSet($acc, $str('team'), $list('add'), $list('remove'), \is_array($b['rotate'] ?? null) ? $b['rotate'] : null)];
            case 'org_invite':      return $this->orgInviteAction($st, $acc, $b, false); // seit 2.61.0: optional «email» + «lang» (Zustellung per E-Mail)
            case 'org_reinvite':    return $this->orgInviteAction($st, $acc, $b, true);
            case 'org_join':        return [200, $st->join($acc, $str('org'), $str('member'), $str('code'), $str('pub'), $list('teams'))]; // seit 2.83.0: «teams» = vorbereitete Teams übernehmen (optional)
            case 'org_invite_info': return [200, $st->inviteInfo($str('org'), $str('member'), $str('code'))]; // seit 2.83.0: vorbereitete Teampakete der Einladung
            case 'org_team_role':   return [200, $st->teamRole($acc, $str('team'), $str('member'), ($b['admin'] ?? false) === true)]; // seit 2.63.0: Team-Admin-Rolle (nur Org-Admin)
            case 'org_member_remove': $st->memberRemove($acc, $str('member')); return [200, ['ok' => true]];
            // Seit 2.105.0 (additiv): Beitritt per Code mit Freigabe durch den Org-Admin
            case 'org_join_set':      return [200, $this->orgJoinSet($st, $acc, $b)];
            case 'org_join_info':     return [200, $this->orgJoinInfo($st, $str('lookup'))];
            case 'org_join_request':  return [201, $this->orgJoinRequest($st, $acc, $b)];
            case 'org_join_withdraw': $st->joinWithdraw($acc, $str('member')); return [200, ['ok' => true]];
            case 'org_join_decide':   return [200, $st->joinDecide($acc, $str('member'), ($b['accept'] ?? false) === true)];
            case 'org_join_check':    $lk = $this->loginKey($str('login')); return [200, ['ok' => $st->joinCheck($acc, $str('member'), $lk) && $this->loginMailOk($str('login'), $lk)]]; // seit 2.144.0: E-Mail-Login nur bestätigt, wenn die Adresse vom Server bestätigt ist
            case 'org_leave':       $st->leave($acc); return [200, ['ok' => true]]; // seit 2.68.0: Mitglied tritt selbst aus der gewählten Organisation aus
        }
        throw new ApiException('unknown_action', 404);
    }

    /** Seit 2.61.0: Einladungs-Mails je Client und Minute bzw. Tag (Missbrauchsbremse; Einladen setzt ohnehin ein Organisations-Konto mit aktiver Lizenz voraus). */
    public const RATE_ORG_MAIL     = 10;
    public const RATE_ORG_MAIL_DAY = 100;

    /**
     * Seit 2.61.0 (additiv, BACKWARD COMPATIBILITY): Einladung (neu oder neuer Link) optional direkt per E-Mail zustellen.
     * Ohne Feld «email» verhält sich alles wie bisher (Antwort unverändert). Mit «email»:
     *  - Adresse und Mail-Versand werden VOR dem Anlegen der Einladung geprüft;
     *  - der Server baut den Link selbst (feste Basis-URL, nie eine vom Client gelieferte Adresse – kein Phishing-Relais);
     *  - die Adresse wird NICHT gespeichert und nicht protokolliert; der Einladungscode läuft dafür einmal durch den Server
     *    (er ist kein Verschlüsselungsschlüssel: gespeichert wird weiterhin nur sein Hash, Teamschlüssel bleiben im Browser);
     *  - schlägt nur der Versand fehl, bleibt die Einladung gültig und die Antwort enthält «mailed:false» (Link manuell weitergeben).
     */
    private function orgInviteAction(OrgStore $st, string $acc, array $b, bool $again): array
    {
        $code = Support::str($b, 'code');
        $email = strtolower(trim(Support::str($b, 'email')));
        $status = $again ? 200 : 201;
        if ($email !== '') {
            if (!self::validEmail($email)) throw new ApiException('bad_email', 400);
            if (!$this->mailEnabled()) throw new ApiException('mail_unavailable', 503);
            $this->s->rateLimit('org_mail', self::RATE_ORG_MAIL);
            $this->s->rateLimit('org_mail_day', self::RATE_ORG_MAIL_DAY, 86400);
        }
        $pre = \is_array($b['pre'] ?? null) ? $b['pre'] : []; // seit 2.83.0: vorbereitete Teampakete (verschlüsselt, der Server kann sie nicht lesen)
        $r = $again ? $st->reinvite($acc, Support::str($b, 'member'), $code, $pre) : $st->invite($acc, $code, Support::str($b, 'team'), $pre);
        if ($email === '') return [$status, $r];
        // Seit 2.83.0: Der Schlüsselteil «k» (öffnet die vorbereiteten Teampakete) steht sonst nur im Link und läuft nur für diese Mail einmal durch den Server (nicht gespeichert, nicht protokolliert).
        $k = Support::str($b, 'k');
        if ($k !== '' && preg_match('/\A[A-Za-z0-9_-]{20,64}\z/D', $k) !== 1) $k = '';
        [$subj, $text] = $this->orgInviteMailText(self::lang($b), (string) $r['org'], (string) $r['member'], $code, $k);
        $r['mailed'] = MailHtml::send($this->mailer(), $email, $subj, $text, self::lang($b), 'org_invite');
        return [$status, $r];
    }

    /* ------------------------------------------------ Beitritt per Code (seit 2.105.0) */
    public const RATE_JOIN_INFO = 20;  // Code-Abfragen je Client und Minute (Raten wird zusätzlich über Fehlzugriffe gebremst)
    public const RATE_JOIN_REQ  = 10;  // Anfragen je Client und Minute
    public const RATE_JOIN_REQ_DAY = 30;
    public const JOIN_MAIL_GAP  = 600; // höchstens eine Info-Mail je Organisation in 10 Minuten

    /**
     * Code einschalten/erneuern/ausschalten und Info-Mail festlegen (nur Org-Admin). Die Info-Mail-Adresse ist eine freiwillige Angabe des Admins;
     * sie wird nur dafür gespeichert (Spalte join_mail, Form «sprache|adresse») und beim Ausschalten oder Löschen der Organisation entfernt.
     */
    private function orgJoinSet(OrgStore $st, string $acc, array $b): array
    {
        $mail = strtolower(trim(Support::str($b, 'mail')));
        if ($mail !== '') {
            if (!self::validEmail($mail)) throw new ApiException('bad_email', 400);
            if (!$this->mailEnabled()) throw new ApiException('mail_unavailable', 503);
            $mail = self::lang($b) . '|' . $mail;
        }
        $lookup = Support::str($b, 'lookup');
        return $st->joinSet($acc, $lookup, $lookup !== '' ? Support::str($b, 'info') : '', $lookup !== '' ? $mail : '');
    }
    private function orgJoinInfo(OrgStore $st, string $lookup): array
    {
        $this->s->rateLimit('org_join_info', self::RATE_JOIN_INFO);
        try { return $st->joinInfo($lookup); }
        catch (ApiException $e) { if ($e->status === 404) $this->s->rateLimit('f_miss', self::RATE_MISS); throw $e; }
    }
    private function orgJoinRequest(OrgStore $st, string $acc, array $b): array
    {
        $this->s->rateLimit('org_join_req', self::RATE_JOIN_REQ);
        $this->s->rateLimit('org_join_req_day', self::RATE_JOIN_REQ_DAY, 86400);
        try { $r = $st->joinRequest($acc, Support::str($b, 'lookup'), Support::str($b, 'pub'), Support::str($b, 'note'), Support::str($b, 'mine')); }
        catch (ApiException $e) { if ($e->status === 404) $this->s->rateLimit('f_miss', self::RATE_MISS); throw $e; }
        $to = (string) $r['mail']; unset($r['mail']);
        if ($to !== '' && str_contains($to, '|') && $this->mailEnabled()) {
            [$ml, $addr] = explode('|', $to, 2);
            try { $this->s->rateLimit('org_join_mail', 1, self::JOIN_MAIL_GAP, (string) $r['org']); $send = true; } catch (ApiException) { $send = false; }
            if ($send && self::validEmail($addr)) {
                // Die Mail nennt keine Namen (der Server kennt sie nicht) – nur den Hinweis und den Link zum Konto.
                [$subj, $text] = $this->orgJoinMailText($ml);
                try { MailHtml::send($this->mailer(), $addr, $subj, $text, $ml, 'org_join'); } catch (\Throwable) { /* Info-Mail ist best effort */ }
            }
        }
        return $r;
    }
    /** Seit 2.144.0: Ist ein E-Mail-Login vom Server bestätigt (Feld «mailOk»)? Benutzernamen und ausgeschaltete Pflicht: ja. */
    private function loginMailOk(string $login, string $key): bool
    {
        if (!self::validEmail(strtolower(trim($login))) || !$this->mvActive()) return true;
        $r = $key !== '' ? $this->db->one('SELECT data FROM ' . $this->t('accounts') . ' WHERE account_key = ?', [$key]) : null;
        $a = $r ? json_decode((string) $r['data'], true) : null;
        return \is_array($a) && !empty($a['mailOk']);
    }
    /** Konto-Schlüssel zu einem Login (für org_join_check); ungültige Angaben ergeben '' (= stimmt nicht überein). */
    private function loginKey(string $login): string
    {
        $u = strtolower(trim($login));
        return (self::validUser($u) || self::validEmail($u)) ? $this->accKey($u) : '';
    }
    public function orgJoinMailText(string $lang): array
    {
        $pre = \in_array($lang, ['fr', 'it', 'en'], true) ? '/' . $lang : '';
        $link = $this->baseUrl() . $pre . '/konto';
        $T = [
            'de' => ['Neue Beitrittsanfrage – terminsuche.ch', "Hallo\n\nJemand möchte deiner Organisation auf terminsuche.ch mit dem Beitrittscode beitreten.\n\nPrüfe die Anfrage und gib sie frei oder lehne sie ab: Melde dich an und öffne Organisation › Mitglieder.\n\n{link}\n\nAus Datenschutzgründen steht in dieser Nachricht kein Name – die Angaben sind verschlüsselt und nur in deinem Konto sichtbar.\n\nDu erhältst diese Nachricht, weil du die Info-Mail für Beitrittsanfragen eingeschaltet hast. Ausschalten kannst du sie unter Organisation › Einstellungen.\n\nterminsuche.ch"],
            'ch' => ['Neui Biitrittsaafroog – terminsuche.ch', "Hoi\n\nÖpper wett dinere Organisation uf terminsuche.ch mit em Biitrittscode biitrete.\n\nLueg d Aafroog aa und gib si frei oder lehn si ab: Mäld di aa und mach Organisation › Mitgliider uf.\n\n{link}\n\nUs Dateschutzgründ staht i dere Nachricht kein Name – d Aagabe sind verschlüsslet und nur i dim Konto sichtbar.\n\nDu überchunsch die Nachricht, will du d Info-Mail für Biitrittsaafrooge iigschalte häsch. Uusschalte chasch si under Organisation › Iistellige.\n\nterminsuche.ch"],
            'fr' => ['Nouvelle demande d’adhésion – terminsuche.ch', "Bonjour\n\nQuelqu’un souhaite rejoindre ton organisation sur terminsuche.ch avec le code d’adhésion.\n\nVérifie la demande puis accepte-la ou refuse-la : connecte-toi et ouvre Organisation › Membres.\n\n{link}\n\nPour protéger les données, ce message ne contient aucun nom – les informations sont chiffrées et visibles uniquement dans ton compte.\n\nTu reçois ce message parce que tu as activé l’e-mail d’information pour les demandes d’adhésion. Tu peux le désactiver sous Organisation › Paramètres.\n\nterminsuche.ch"],
            'it' => ['Nuova richiesta di adesione – terminsuche.ch', "Ciao\n\nQualcuno desidera unirsi alla tua organizzazione su terminsuche.ch con il codice di adesione.\n\nControlla la richiesta e approvala o rifiutala: accedi e apri Organizzazione › Membri.\n\n{link}\n\nPer proteggere i dati, questo messaggio non contiene nomi – le informazioni sono cifrate e visibili solo nel tuo account.\n\nRicevi questo messaggio perché hai attivato l’e-mail informativa per le richieste di adesione. Puoi disattivarla in Organizzazione › Impostazioni.\n\nterminsuche.ch"],
            'en' => ['New join request – terminsuche.ch', "Hello\n\nSomeone would like to join your organisation on terminsuche.ch using the join code.\n\nReview the request and approve or decline it: sign in and open Organisation › Members.\n\n{link}\n\nTo protect privacy, this message contains no names – the details are encrypted and only visible in your account.\n\nYou are receiving this message because you turned on the info email for join requests. You can turn it off under Organisation › Settings.\n\nterminsuche.ch"],
        ];
        [$subj, $text] = $T[$lang] ?? $T['de'];
        return [$subj, str_replace('{link}', $link, $text)];
    }

    /** Seit 2.61.0: Text der Einladungs-Mail. Deutsch/Schweizerdeutsch hier, FR/IT/EN in MailTexts::orgInvite(). */
    public function orgInviteMailText(string $lang, string $org, string $member, string $code, string $k = ''): array
    {
        $pre = \in_array($lang, ['fr', 'it', 'en'], true) ? '/' . $lang : '';
        $link = $this->baseUrl() . $pre . '/konto#org=' . $org . '.' . $member . '.' . $code . ($k !== '' ? '.' . $k : '');
        // Seit 2.67.5: direkter Link zum Abschnitt «Einladung annehmen» der Anleitung (je Sprache eigener Seitenname; CH = /ch/anleitung).
        $guide = ['fr' => '/guide', 'it' => '/guida', 'en' => '/guide', 'ch' => '/anleitung'][$lang] ?? '/anleitung';
        $help = $this->baseUrl() . ($lang === 'ch' ? '/ch' : $pre) . $guide . '#einladung';
        if ($pre !== '' && ($x = MailTexts::orgInvite($lang)) !== null) return [$x[0], str_replace(['{link}', '{help}'], [$link, $help], $x[1])];
        $T = [
            'de' => ['Einladung zu einer Organisation – terminsuche.ch',
                "Hallo\n\nDu wurdest zu einer Organisation auf terminsuche.ch eingeladen.\n\nSo trittst du bei: Melde dich mit deinem Konto an (oder erstelle kostenlos eines) und öffne danach diesen Link:\n\n{link}\n\nBei Fragen findest du hier die Anleitung für den ersten Login:\n\n{help}\n\nDer Link ist 14 Tage gültig und nur für dich bestimmt. Leite ihn nicht weiter: Wer ihn hat, kann der Organisation beitreten.\n\nNach dem Beitritt sehen die Verantwortlichen der Organisation, dass dein Konto Mitglied ist. Deine übrigen Umfragen und Daten bleiben privat; Teammitglieder sehen nur, was ihr bewusst im Team-Bereich ablegt.\n\nWir speichern deine E-Mail-Adresse nicht; sie wurde nur für den Versand dieser Nachricht verwendet. Du erwartest keine Einladung? Dann ignoriere diese Nachricht.\n\nterminsuche.ch"],
            'ch' => ['Iiladig zu ere Organisation – terminsuche.ch',
                "Hoi\n\nDu bisch zu ere Organisation uf terminsuche.ch iiglade worde.\n\nSo trittsch bi: Mäld di mit dim Konto aa (oder erstell gratis eis) und mach nachher dä Link uf:\n\n{link}\n\nBi Frooge findsch do d Aaleitig für s erschte Login:\n\n{help}\n\nDe Link isch 14 Täg gültig und nur für dich bestimmt. Leit en nöd wiiter: Wär en het, cha de Organisation beitrete.\n\nNach em Biitritt gsehnd d Verantwortliche vo de Organisation, dass dis Konto Mitglied isch. Dini andere Umfrage und Date bliibed privat; Teammitgliider gsehnd nur, was ihr bewusst im Team-Bereich ablegged.\n\nMir speicheret dini E-Mail-Adrässe nöd; si isch nur für de Versand vo dere Nachricht bruucht worde. Du erwartisch kei Iiladig? Denn ignorier die Nachricht.\n\nterminsuche.ch"],
        ];
        [$subj, $text] = $T[$lang] ?? $T['de'];
        return [$subj, str_replace(['{link}', '{help}'], [$link, $help], $text)];
    }

    /**
     * Seit 2.54.1: Org-Admin setzt die 2FA eines Mitglieds sofort zurück (Gerät verloren). Entfernt nur die zweite Hürde:
     * Passwort, Tresor und Ersatzschlüssel bleiben unverändert; wegen der Pflicht muss das Mitglied die 2FA beim nächsten Mal neu einrichten.
     * Das Mitglied sieht den Zeitpunkt im Konto («mfaReset»). Der Admin braucht selbst eine aktive 2FA.
     */
    private function orgMfaReset(OrgStore $st, string $adminKey, bool $adminMfa, string $memberId): array
    {
        if (!$adminMfa) throw new ApiException('mfa_setup_first', 409);
        $target = $st->mfaResetTarget($adminKey, $memberId);
        $t = $this->t('accounts');
        $done = $this->db->transaction(function () use ($target, $t) {
            $row = $this->db->one("SELECT data FROM $t WHERE account_key = ?" . $this->db->forUpdate(), [$target]);
            if (!$row) return false;
            $acc = json_decode((string) $row['data'], true);
            if (!\is_array($acc)) return false;
            unset($acc['mfa'], $acc['mfaFails'], $acc['mfaLocks']);
            $acc['mfaReset'] = ['at' => time(), 'by' => 'org'];
            $this->saveAcc($target, $acc);
            return true;
        });
        if (!$done) throw new ApiException('not_found', 404);
        return ['ok' => true];
    }

    private function t(string $n): string { return $this->db->t($n); }
    private function legacyDir(): string { return (string) ($this->options['legacyDir'] ?? ''); }
    private function legacyAccDir(): string { return (string) ($this->options['legacyAccDir'] ?? ''); }
    private function body(): array { return $this->body ??= $this->s->jsonBody(self::MAX_BODY); }
    private function post(string $bucket, int $limit): array
    {
        $this->s->requireMethod('POST'); $this->s->validateOrigin(); $this->s->rateLimit($bucket, $limit);
        return $this->body();
    }

    /**
     * Seit 2.100.0 (SICHERHEIT, additiv): globale Speichergrenze (Option maxBytes, 0 = aus) für Formulare, Antworten und Konten –
     * gemessen getrennt von den Umfragen (TerminApi), damit sich beide Bereiche nicht gegenseitig sperren.
     * BACKWARD COMPATIBILITY: geprüft wird nur beim Anlegen NEUER Formulare und Konten. Antworten auf bestehende Formulare
     * und das Speichern bestehender Konten bleiben immer möglich. Ohne information_schema (z. B. SQLite) wird nicht geprüft.
     */
    private function storageGuard(): void
    {
        $max = (int) ($this->options['maxBytes'] ?? 0);
        if ($max <= 0) return;
        try {
            $r = $this->db->one('SELECT COALESCE(SUM(data_length + index_length), 0) AS n FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name IN (?, ?, ?)', [$this->t('forms'), $this->t('form_responses'), $this->t('accounts')]);
        } catch (\Throwable $e) { return; }
        if ($r && (int) $r['n'] >= $max) throw new ApiException('storage_full', 507);
    }

    /**
     * Seit 2.100.0 (SICHERHEIT): Mitgliedschaften eines Kontos in Organisationen entfernen, bevor seine Zeile gelöscht wird
     * (sonst «erbt» eine spätere Registrierung derselben Adresse/desselben Namens die Rolle). Läuft in der Transaktion des Aufrufers.
     * Liefert false (nichts gelöscht), wenn das Konto Admin einer Organisation ist. Fehlen die Tabellen (vor 2.46.0): true.
     */
    private function dropOrgRows(string $key): bool
    {
        try { $rows = $this->db->all('SELECT id, role FROM ' . $this->t('org_members') . ' WHERE account_key = ?', [$key]); }
        catch (\Throwable) { return true; }
        foreach ($rows as $r) if ((string) $r['role'] === 'admin') return false;
        foreach ($rows as $r) {
            $this->db->exec('DELETE FROM ' . $this->t('org_team_members') . ' WHERE member_id = ?', [$r['id']]);
            $this->db->exec('DELETE FROM ' . $this->t('org_members') . ' WHERE id = ?', [$r['id']]);
        }
        return true;
    }

    /* ======================= Umfragen ======================= */

    /** Lädt eine gültige Umfrage (inkl. automatischer Übernahme aus der alten Ablage). */
    private function form(string $id, bool $lock = false, bool $withData = false): array
    {
        if (!Support::validId($id)) throw new ApiException('not_found', 404);
        $cols = 'id, admin_hash, closed, responses_count, created_at, expires_at' . ($withData ? ', data' : '');
        $f = $this->db->one("SELECT $cols FROM " . $this->t('forms') . ' WHERE id = ?' . ($lock ? $this->db->forUpdate() : ''), [$id]);
        if (!$f) throw new ApiException('not_found', 404);
        if (time() > (int) $f['expires_at']) { $this->deleteForm($id); throw new ApiException('not_found', 404); }
        return $f;
    }
    /** Wie form() ohne Sperre, zählt aber Fehlzugriffe (Raten/Scannen von IDs). Seit 2.46.2; nicht in Transaktionen aufrufen. */
    private function formOrMiss(string $id, bool $withData): array
    {
        try { return $this->form($id, false, $withData); }
        catch (ApiException $e) { if ($e->status === 404) $this->s->rateLimit('f_miss', self::RATE_MISS); throw $e; }
    }
    private function legacyForm(string $id): void
    {
        if ($this->legacyDir() === '' || !Support::validId($id)) return;
        if ($this->db->one('SELECT id FROM ' . $this->t('forms') . ' WHERE id = ?', [$id])) return;
        (new FormImporter($this->db))->importForm($this->legacyDir(), $id);
    }
    public function deleteForm(string $id): int
    {
        $this->db->exec('DELETE FROM ' . $this->t('form_responses') . ' WHERE form_id = ?', [$id]);
        $n = $this->db->exec('DELETE FROM ' . $this->t('forms') . ' WHERE id = ?', [$id]);
        FormImporter::removeFormBackup($this->legacyDir(), $id);
        return $n;
    }
    private function checkToken(array $f, string $token): void
    {
        if ($token === '' || !hash_equals((string) $f['admin_hash'], hash('sha256', $token))) throw new ApiException('forbidden', 403);
    }

    private function create(): array
    {
        $this->s->requireMethod('POST'); $this->s->validateOrigin(); $this->s->rateLimit('f_create', self::RATE_CREATE);
        $this->s->rateLimit('f_create_day', self::RATE_CREATE_DAY, 86400); // seit 2.46.2
        if (($this->options['acceptNew'] ?? true) === false) throw new ApiException('maintenance', 503);
        $max = (int) ($this->options['maxForms'] ?? self::MAX_FORMS_TOTAL);
        if ((int) $this->db->one('SELECT COUNT(*) AS n FROM ' . $this->t('forms'))['n'] >= $max) throw new ApiException('storage_full', 507);
        $b = $this->body();
        $blob = Support::blob($b['blob'] ?? null, self::MAX_FORM_BLOB);
        $this->storageGuard();                                          // seit 2.100.0
        // Seit 2.112.0 (BACKWARD COMPATIBILITY): Premium-Status nur aus einem gültigen, aktiven Lizenzschlüssel (additives Feld «licenseKey»). Ein fehlender oder
        // ungültiger Schlüssel ist KEIN Fehler, die Umfrage zählt dann als kostenlos. Ältere Clients senden den Schlüssel nur bei langer Aufbewahrung (402-Pfad unverändert).
        $ls = $this->options['licenses'] ?? null;
        $keyIn = Support::str($b, 'licenseKey');
        $pro = $ls instanceof LicenseService && $ls->activeKey($keyIn); // activeKey('') ist false (ausser im offenen Testbetrieb «proOpen», wie bisher)
        try { $this->s->budget('f_create_bytes_day', \strlen($blob), $pro ? self::CREATE_BUDGET_PRO_DAY : self::CREATE_BUDGET_FREE_DAY); }
        catch (ApiException $e) { if ($e->errorCode === 'quota') throw new ApiException('quota_create', $e->status, $e->headers, ['pro' => $pro]); throw $e; }
        // Der gemeinsame Zähler (Antworten, Konten, neue Formulare; 100 MB) bleibt für kostenlose Umfragen unverändert. Lizenzierte Umfragen zählen nur im eigenen Budget,
        // sonst wäre das Premium-Budget von 500 MB wegen der 100 MB des gemeinsamen Zählers wirkungslos.
        if (!$pro) $this->s->budget('f_bytes_day', \strlen($blob), self::BUDGET_DAY); // seit 2.100.0
        $daysRaw = $b['expiresDays'] ?? self::DEFAULT_DAYS;
        $days = \is_int($daysRaw) && \in_array($daysRaw, self::ALLOWED_DAYS, true) ? $daysRaw : self::DEFAULT_DAYS;
        if (\is_int($daysRaw) && \in_array($daysRaw, self::PRO_DAYS, true)) {
            if (!$pro) throw new ApiException('license_required', 402);
            $days = $daysRaw;
        }
        do { $id = Support::randomId(12); } while ($this->db->one('SELECT id FROM ' . $this->t('forms') . ' WHERE id = ?', [$id]) || is_dir($this->legacyDir() . '/' . $id));
        $token = Support::randomId(24); $now = time();
        $this->db->exec('INSERT INTO ' . $this->t('forms') . " (id, data, admin_hash, closed, responses_count, created_at, expires_at, source) VALUES (?, ?, ?, 0, 0, ?, ?, 'new')",
            [$id, $blob, hash('sha256', $token), $now, $now + $days * 86400]);
        return [201, ['id' => $id, 'adminToken' => $token, 'expiresAt' => $now + $days * 86400]];
    }

    private function get(): array
    {
        $this->s->requireMethod('GET'); $this->s->rateLimit('f_read', self::RATE_READ);
        $id = \is_string($this->req->query['id'] ?? null) ? $this->req->query['id'] : '';
        $this->legacyForm($id);
        $f = $this->formOrMiss($id, true);
        return [200, ['blob' => $f['data'], 'closed' => (bool) $f['closed'], 'expiresAt' => (int) $f['expires_at']]];
    }

    private function respond(): array
    {
        $b = $this->post('f_respond', self::RATE_RESPOND);
        $id = Support::str($b, 'id');
        $blob = Support::blob($b['blob'] ?? null, self::MAX_RESPONSE_BLOB);
        // Seit 2.46.2: Schutz gegen das Volllaufen eines fremden Formulars (je Formular gesamt und je Client und Formular)
        if (Support::validId($id)) {
            // Seit 2.100.0 (SICHERHEIT): zuerst die Grenze je Client, dann der gemeinsame Zähler des Formulars (siehe TerminApi::vote)
            $this->s->rateLimit('f_respond_ip_form', self::RATE_RESPOND_IP_FORM, 3600, ($this->req->server['REMOTE_ADDR'] ?? '') . '|' . $id);
            $this->s->rateLimit('f_respond_form', self::RATE_RESPOND_FORM, 60, $id);
        }
        // Seit 2.16.0 (additiv, BACKWARD COMPATIBILITY): optionale «pub»-Kopie. Sie wird im selben Feld hinter einem «.» abgelegt
        // (Base64url enthält keinen Punkt) – kein Schema-Wechsel; alte Antworten ohne «.» bleiben unverändert gültig.
        if (isset($b['pub'])) $blob .= '.' . Support::blob($b['pub'], self::MAX_PUB_BLOB);
        // Seit 2.100.0 (SICHERHEIT): Datenbudget je Client und Tag (gleicher Zähler wie neue Formulare). Normale Antworten (wenige KB) sind unberührt.
        $this->s->budget('f_bytes_day', \strlen($blob), self::BUDGET_DAY);
        $rid = Support::randomId(12);
        $this->legacyForm($id);
        $this->db->transaction(function () use ($id, $blob, $rid) {
            $f = $this->form($id, true);
            if (!empty($f['closed'])) throw new ApiException('closed', 409);
            if ((int) $f['responses_count'] >= self::MAX_RESPONSES) throw new ApiException('full', 409);
            // Nur das Datum wird gespeichert (keine Uhrzeit, keine IP).
            $this->db->exec('INSERT INTO ' . $this->t('form_responses') . ' (form_id, response_id, data, day) VALUES (?, ?, ?, ?)', [$id, $rid, $blob, gmdate('Y-m-d')]);
            $this->db->exec('UPDATE ' . $this->t('forms') . ' SET responses_count = responses_count + 1 WHERE id = ?', [$id]);
        });
        return [201, ['ok' => true]];
    }

    private function results(): array
    {
        $b = $this->post('f_admin', self::RATE_ADMIN);
        $id = Support::str($b, 'id');
        $this->legacyForm($id);
        $f = $this->form($id, false, true);
        $this->checkToken($f, Support::str($b, 'token'));
        $list = [];
        foreach ($this->db->all('SELECT response_id, data, day FROM ' . $this->t('form_responses') . ' WHERE form_id = ? ORDER BY seq', [$id]) as $r) {
            $list[] = ['id' => $r['response_id'], 'blob' => explode('.', (string) $r['data'], 2)[0], 'd' => (string) $r['day']]; // «pub»-Teil bleibt dem Admin-Client verborgen/unnötig
        }
        return [200, ['blob' => $f['data'], 'responses' => $list, 'closed' => (bool) $f['closed'], 'expiresAt' => (int) $f['expires_at'], 'createdAt' => (int) $f['created_at']]];
    }

    /**
     * Seit 2.16.0 (additiv): liefert nur die anonymen «pub»-Kopien (verschlüsselt mit dem Formularschlüssel, den nur Link-Besitzer kennen).
     * Der Server kann sie nicht lesen. Es gibt sie nur, wenn der Ersteller die Teilnehmer-Auswertung aktiviert hat.
     */
    private function pubResults(): array
    {
        $this->s->requireMethod('GET'); $this->s->rateLimit('f_read', self::RATE_READ);
        $id = \is_string($this->req->query['id'] ?? null) ? $this->req->query['id'] : '';
        $this->legacyForm($id);
        $f = $this->formOrMiss($id, false);
        $list = [];
        foreach ($this->db->all('SELECT data FROM ' . $this->t('form_responses') . ' WHERE form_id = ? ORDER BY seq', [$id]) as $r) {
            $parts = explode('.', (string) $r['data'], 2);
            if (isset($parts[1]) && $parts[1] !== '') $list[] = $parts[1];
        }
        return [200, ['p' => $list, 'closed' => (bool) $f['closed']]];
    }

    /** Seit 2.8.0 (additiv): ersetzt den verschlüsselten Formular-Block (nur mit Admin-Token). Antworten bleiben unberührt. */
    private function update(): array
    {
        $b = $this->post('f_admin', self::RATE_ADMIN);
        $id = Support::str($b, 'id'); $token = Support::str($b, 'token');
        $blob = Support::blob($b['blob'] ?? null, self::MAX_FORM_BLOB);
        $this->legacyForm($id);
        // Seit 2.131.0 (SICHERHEIT): Mit «Umfrage bearbeiten» lassen sich ganze Umfragen ersetzen (bisher nur Beschreibung/Logo-Grösse). Damit «update» das
        // Tagesbudget für neue Daten nicht umgeht, zählt der ZUWACHS gegenüber dem bisherigen Block im gemeinsamen Zähler f_bytes_day (wie Antworten).
        // Gleich grosse oder kleinere Blöcke (z. B. Text korrigiert) zählen nicht. Budget vor der Transaktion (eigene Transaktion), erst nach geprüftem Token.
        $old = $this->form($id, false, true); $this->checkToken($old, $token);
        $grow = \strlen($blob) - \strlen((string) ($old['data'] ?? ''));
        if ($grow > 0) $this->s->budget('f_bytes_day', $grow, self::BUDGET_DAY);
        $this->db->transaction(function () use ($id, $token, $blob) {
            $f = $this->form($id, true); $this->checkToken($f, $token);
            $this->db->exec('UPDATE ' . $this->t('forms') . ' SET data = ? WHERE id = ?', [$blob, $id]);
        });
        return [200, ['ok' => true]];
    }

    private function close(): array
    {
        $b = $this->post('f_admin', self::RATE_ADMIN);
        $id = Support::str($b, 'id'); $token = Support::str($b, 'token');
        $closed = ($b['closed'] ?? true) !== false;
        $this->legacyForm($id);
        $this->db->transaction(function () use ($id, $token, $closed) {
            $f = $this->form($id, true); $this->checkToken($f, $token);
            $this->db->exec('UPDATE ' . $this->t('forms') . ' SET closed = ? WHERE id = ?', [$closed ? 1 : 0, $id]);
        });
        return [200, ['ok' => true, 'closed' => $closed]];
    }

    private function deleteResponse(): array
    {
        $b = $this->post('f_admin', self::RATE_ADMIN);
        $id = Support::str($b, 'id'); $token = Support::str($b, 'token'); $rid = Support::str($b, 'rid');
        if (!Support::validId($rid)) throw new ApiException('not_found', 404);
        $this->legacyForm($id);
        $this->db->transaction(function () use ($id, $token, $rid) {
            $f = $this->form($id, true); $this->checkToken($f, $token);
            if (!$this->db->one('SELECT seq FROM ' . $this->t('form_responses') . ' WHERE form_id = ? AND response_id = ?', [$id, $rid])) throw new ApiException('not_found', 404);
            $this->db->exec('DELETE FROM ' . $this->t('form_responses') . ' WHERE form_id = ? AND response_id = ?', [$id, $rid]);
            $this->db->exec('UPDATE ' . $this->t('forms') . ' SET responses_count = (SELECT COUNT(*) FROM ' . $this->t('form_responses') . ' WHERE form_id = ?) WHERE id = ?', [$id, $id]);
        });
        return [200, ['ok' => true]];
    }

    /**
     * Seit 2.100.0 (additiv, SICHERHEIT): mehrere Antworten in einem Aufruf löschen (nur mit Admin-Token). Gedacht für Antworten, die der
     * Admin-Client nicht entschlüsseln kann (z. B. von jemandem eingespielt, der nur die Formular-ID kennt). Der Server kann nicht prüfen,
     * ob eine Antwort lesbar ist – die Auswahl trifft der Admin-Client. Body: id, token, rids (höchstens 500 IDs je Aufruf).
     */
    public const MAX_DEL_BATCH = 500;
    private function deleteResponses(): array
    {
        $b = $this->post('f_admin', self::RATE_ADMIN);
        $id = Support::str($b, 'id'); $token = Support::str($b, 'token');
        $rids = \is_array($b['rids'] ?? null) ? array_values($b['rids']) : [];
        if (!$rids || \count($rids) > self::MAX_DEL_BATCH) throw new ApiException('bad_request', 400);
        foreach ($rids as $r) if (!\is_string($r) || !Support::validId($r)) throw new ApiException('bad_request', 400);
        $rids = array_values(array_unique($rids));
        $this->legacyForm($id);
        $n = $this->db->transaction(function () use ($id, $token, $rids) {
            $f = $this->form($id, true); $this->checkToken($f, $token);
            $n = 0;
            foreach ($rids as $rid) $n += $this->db->exec('DELETE FROM ' . $this->t('form_responses') . ' WHERE form_id = ? AND response_id = ?', [$id, $rid]);
            $this->db->exec('UPDATE ' . $this->t('forms') . ' SET responses_count = (SELECT COUNT(*) FROM ' . $this->t('form_responses') . ' WHERE form_id = ?) WHERE id = ?', [$id, $id]);
            return $n;
        });
        return [200, ['ok' => true, 'deleted' => $n]];
    }

    private function delete(): array
    {
        $b = $this->post('f_admin', self::RATE_ADMIN);
        $id = Support::str($b, 'id');
        $this->legacyForm($id);
        $f = $this->form($id); $this->checkToken($f, Support::str($b, 'token'));
        $this->db->transaction(fn () => $this->deleteForm($id));
        return [200, ['ok' => true]];
    }

    public function cleanupExpired(): int
    {
        $ids = array_column($this->db->all('SELECT id FROM ' . $this->t('forms') . ' WHERE expires_at < ?', [time()]), 'id');
        foreach ($ids as $id) $this->deleteForm((string) $id);
        return \count($ids);
    }

    /* ======================= Konten ======================= */

    public static function validUser(string $u): bool { return preg_match('/\A[a-z0-9._-]{3,40}\z/D', $u) === 1; }
    public static function validEmail(string $e): bool
    {
        return \strlen($e) <= 254 && filter_var($e, FILTER_VALIDATE_EMAIL) !== false && preg_match('/[\r\n\s,;<>"]/', $e) !== 1;
    }
    private function userFromBody(array $b): string
    {
        $u = strtolower(trim(Support::str($b, 'user')));
        if (!self::validUser($u) && !self::validEmail($u)) throw new ApiException('bad_user');
        return $u;
    }
    private static function b64field(array $b, string $k, int $min, int $max): string
    {
        $v = Support::str($b, $k);
        if (\strlen($v) < $min || \strlen($v) > $max || preg_match('/\A[A-Za-z0-9_-]+\z/D', $v) !== 1) throw new ApiException('bad_' . $k);
        return $v;
    }
    private static function codeField(array $b): string
    {
        $c = strtoupper(preg_replace('/[^A-Za-z2-7]/', '', Support::str($b, 'code')) ?? '');
        if (preg_match('/\A[A-Z2-7]{32}\z/D', $c) !== 1) throw new ApiException('bad_code');
        return $c;
    }

    /**
     * BACKWARD COMPATIBILITY: Kontoschlüssel = HMAC('user:'.name, Server-Salt) wie in f/api.php.
     * Der Salt der alten Version (f/data/.salt) wird beim ersten Gebrauch übernommen, damit
     * bestehende Konten gefunden werden und Schein-Salts für unbekannte Namen stabil bleiben.
     */
    public function ensureAccSalt(): void { $this->accSalt(); }

    private function accSalt(): string
    {
        $m = $this->t('meta');
        $r = $this->db->one("SELECT v FROM $m WHERE k = ?", ['acc_salt']);
        if ($r) return (string) $r['v'];
        $legacy = $this->legacyDir() !== '' ? @file_get_contents($this->legacyDir() . '/.salt') : false;
        $v = \is_string($legacy) && \strlen($legacy) >= 32 ? $legacy : Support::b64u(random_bytes(32));
        try { $this->db->exec("INSERT INTO $m (k, v) VALUES (?, ?)", ['acc_salt', $v]); } catch (\Throwable) {}
        return (string) $this->db->one("SELECT v FROM $m WHERE k = ?", ['acc_salt'])['v'];
    }
    /** Roher Schlüssel einer Adresse (HMAC). Für Konten ohne E-Mail-Änderung identisch mit dem Konto-Schlüssel. */
    private function rawKey(string $user): string { return hash_hmac('sha256', 'user:' . $user, $this->accSalt()); }
    /**
     * Konto-Schlüssel einer Adresse. Seit 2.64.0 (BACKWARD COMPATIBILITY): Hat ein Konto seine E-Mail-Adresse geändert, bleibt sein
     * Konto-Schlüssel (und damit Organisation, 2FA, Passkeys, Komfort-Hinterlegung) UNVERÄNDERT; die neue Adresse verweist per Alias
     * (meta «al:…») darauf. Konten ohne Änderung haben keinen Alias und verhalten sich wie bisher.
     */
    private function accKey(string $user): string
    {
        $raw = $this->rawKey($user);
        $key = $raw;
        try {
            $al = $this->db->one('SELECT v FROM ' . $this->t('meta') . ' WHERE k = ?', ['al:' . substr($raw, 0, 61)]);
            if ($al && preg_match('/\A[a-f0-9]{64}\z/D', (string) $al['v']) === 1) $key = (string) $al['v'];
        } catch (\Throwable) { /* Tabelle fehlt: kein Alias */ }
        if ($this->legacyAccDir() !== '' && !$this->db->one('SELECT account_key FROM ' . $this->t('accounts') . ' WHERE account_key = ?', [$key])) {
            (new FormImporter($this->db))->importAccount($this->legacyAccDir(), $key);
        }
        return $key;
    }
    /** Seit 2.64.0: Gilt diese Adresse noch für das Konto? Ohne Feld «cur» (nie geändert) immer ja. */
    private function curOk(array $acc, string $user): bool
    {
        return !isset($acc['cur']) || (\is_string($acc['cur']) && hash_equals($acc['cur'], $this->rawKey($user)));
    }
    private function saveAcc(string $key, array $acc): void
    {
        $this->db->exec('UPDATE ' . $this->t('accounts') . ' SET data = ?, last_seen = ? WHERE account_key = ?', [(string) json_encode($acc, JSON_UNESCAPED_SLASHES), (int) ($acc['lastSeen'] ?? 0), $key]);
    }

    /**
     * Konto unter Sperre bearbeiten. $fn(array &$acc) liefert ein Ergebnis-Array oder einen
     * Fehlercode (string). Änderungen an $acc (z. B. Fehlversuch-Zähler) werden IMMER gespeichert.
     */
    private function accountOp(string $user, callable $fn): array
    {
        return $this->accountOpKey($this->accKey($user), $fn, $user);
    }
    /** Seit 2.133.0: wie accountOp, aber über den Konto-Schlüssel (Anmeldung mit Passkey kennt den Benutzernamen nicht). $user = null: ohne Adressprüfung. */
    private function accountOpKey(string $key, callable $fn, ?string $user = null): array
    {
        $t = $this->t('accounts');
        $result = $this->db->transaction(function () use ($key, $t, $fn, $user) {
            $row = $this->db->one("SELECT data FROM $t WHERE account_key = ?" . $this->db->forUpdate(), [$key]);
            if (!$row) return false;
            $acc = json_decode((string) $row['data'], true);
            if (!\is_array($acc)) throw new ApiException('server_error', 500);
            if ($user !== null && !$this->curOk($acc, $user)) return false; // seit 2.64.0: die frühere Adresse eines Kontos mit geänderter E-Mail meldet nicht mehr an
            $res = $fn($acc);
            if ($acc === null) $this->db->exec("DELETE FROM $t WHERE account_key = ?", [$key]);
            else $this->saveAcc($key, $acc);
            return $res;
        });
        // Seit 2.46.2: Fehlversuche zählen je Client über alle Konten hinweg (Credential-Stuffing/Passwort-Raten über viele Konten).
        // Ausserhalb der Transaktion, damit keine verschachtelte Transaktion entsteht.
        if ($result === false || $result === 'forbidden') $this->s->rateLimit('acc_fail', self::RATE_ACC_FAIL);
        if ($result === false) { usleep(random_int(150000, 300000)); throw new ApiException('forbidden', 403); }
        if (\is_string($result)) {
            throw new ApiException($result, match ($result) { 'locked', 'mail_wait' => 429, 'conflict' => 409, 'bad_token' => 400, 'mfa_expired', 'mfa_limit', 'mfa_exists', 'pk_stale' => 409, 'bad_pk' => 400, 'not_found' => 404, 'mfa_org_required' => 403, 'comfort_unavailable' => 503, default => 403 });
        }
        // Erfolgreiche Aktion aus der Datenbank → Sicherung der alten Version wird nicht mehr gebraucht.
        FormImporter::removeAccountBackup($this->legacyAccDir(), $key);
        return $result;
    }
    /**
     * Seit 2.54.0: Hat das Konto 2FA aktiviert, braucht jede Aktion mit Passwort-/Schlüssel-Nachweis zusätzlich ein gültiges
     * Sitzungs-Token («mfaTok», aus acc_mfa_verify). Konten ohne 2FA verhalten sich wie bisher. $gate=false: nur Anmelde-Schritte.
     */
    private function verifyAuth(array &$acc, string $hashKey, string $auth, bool $gate = true): ?string
    {
        $now = time();
        if ((int) ($acc['lockUntil'] ?? 0) > $now) { $this->headers['Retry-After'] = (string) ((int) $acc['lockUntil'] - $now); return 'locked'; }
        if (!password_verify($auth, (string) ($acc[$hashKey] ?? ''))) {
            $acc['fails'] = (int) ($acc['fails'] ?? 0) + 1;
            if ($acc['fails'] >= self::LOCK_AFTER) { $acc['lockUntil'] = $now + self::LOCK_SECONDS; $acc['fails'] = 0; }
            usleep(random_int(150000, 300000));
            return 'forbidden';
        }
        $acc['fails'] = 0; $acc['lastSeen'] = $now;
        // Seit 2.133.0: Die Sitzung aus einer Anmeldung mit Passkey (Gerätebestätigung) ersetzt den zweiten Faktor.
        if ($gate && Mfa::enabled($acc) && !$this->mfa($acc)->validToken($acc, Support::str($this->body(), 'mfaTok')) && !$this->pkSession($acc)) return 'mfa_required';
        return null;
    }

    /* --- 2FA (seit 2.54.0) --- */
    private function mfaSecret(): string
    {
        $sec = (string) ($this->options['escrowSecret'] ?? '');
        return \strlen($sec) < 16 ? $this->s->secret('mfa') : $sec;
    }
    /** WebAuthn-RP-ID = Domain der Anfrage (ohne Port, ohne «www.»). */
    private function rpId(): string
    {
        $host = strtolower((string) ($this->options['mfaRpId'] ?? preg_replace('/:\d+\z/', '', (string) ($this->req->server['HTTP_HOST'] ?? ''))));
        if (str_starts_with($host, 'www.')) $host = substr($host, 4); // lbuchs/WebAuthn akzeptiert auch Subdomänen der RP-ID
        return $host;
    }
    private function mfa(array $acc, ?string $user = null): Mfa
    {
        $host = $this->rpId();
        $user ??= $this->userFromBody($this->body());
        // seit 2.58.0: Passkeys ohne Domainangabe (vor 2.58.0 angelegt) gehören zur Hauptdomain, wenn die Anfrage an einer der Sprachdomains ankommt
        $legacy = \in_array($host, ['terminsuche.ch', 'terminsuechi.ch', 'trouvedate.ch', 'trovadata.ch', 'finddate.ch'], true) ? 'terminsuche.ch' : '';
        return new Mfa($this->mfaSecret(), $this->accKey($user), $host, 'terminsuche.ch', null, $legacy);
    }
    /* --- Passkey-Anmeldung (seit 2.133.0) --- */
    private function pk(string $accKey): Passkey { return new Passkey($this->mfaSecret(), $accKey, $this->rpId()); }
    /** Gilt das mitgeschickte «mfaTok» als Sitzung aus einer Passkey-Anmeldung? Konten ohne Passkeys: immer nein (unverändert). */
    private function pkSession(array $acc): bool
    {
        if (empty($acc['pkl']['t'])) return false;
        $key = $this->accKey($this->userFromBody($this->body()));
        // Seit 2.134.0: Verbietet eine Organisation die Passkey-Anmeldung, zählt eine früher ausgestellte Passkey-Sitzung nicht mehr als zweiter Faktor.
        return $this->pk($key)->validToken($acc, Support::str($this->body(), 'mfaTok')) && !$this->pkDenied($key);
    }
    /** Seit 2.134.0: Verbietet eine Organisation des Kontos die Anmeldung ohne Passwort mit Passkey? Ohne Organisationen/Update: nein (wie bisher). */
    private function pkDenied(string $accKey): bool
    {
        if (!(($this->options['licenses'] ?? null) instanceof LicenseService)) return false;
        return $this->orgStore()->deniesPasskey($accKey);
    }
    /** Neue Passkeys für die Anmeldung ohne Passwort einrichten: nur wenn keine Organisation des Kontos sie verbietet. */
    private function pkNewDenied(array $b): ?string
    {
        return $this->pkDenied($this->accKey($this->userFromBody($b))) ? 'pk_org_denied' : null;
    }
    private static function pkIndex(string $rp, string $cid): string { return 'pk:' . substr(hash('sha256', $rp . '|' . $cid), 0, 61); }
    private function pkIndexDrop(array $ids): void
    {
        foreach ($ids as [$rp, $cid]) { try { $this->db->exec('DELETE FROM ' . $this->t('meta') . ' WHERE k = ?', [self::pkIndex($rp, $cid)]); } catch (\Throwable) {} }
    }
    /** Antwortfelder nach einer Passwort-Anmeldung: Anzahl Passkeys und Block «a» (der Browser prüft und erneuert ihn bei Bedarf). Ohne Passkeys: keine Felder. */
    private static function pkInfo(array $acc): array
    {
        if (!Passkey::has($acc)) return [];
        return ['pk' => \count($acc['pkl']['k']), 'pka' => Passkey::authBlob($acc)];
    }
    /** Passwort geändert/zurückgesetzt: neuer Block «a» aus dem Body (neuer Programmstand) oder – ohne Angabe – Block verwerfen («stale»). */
    private static function pkAfterPassword(array &$acc, array $b): void
    {
        if (!Passkey::has($acc)) return;
        $a = Support::str($b, 'pkAuth');
        if (Passkey::blobOk($a)) Passkey::setAuthBlob($acc, $a); else Passkey::dropAuthBlob($acc);
    }
    /**
     * Fehlversuch beim zweiten Faktor. Eigener Zähler («mfaFails»), der durch ein richtiges Passwort NICHT zurückgesetzt wird
     * (sonst könnte, wer das Passwort kennt, unbegrenzt Codes raten). Nach LOCK_AFTER Fehlern wird das Konto gesperrt; die Sperre
     * verdoppelt sich bei jeder Wiederholung (15 Min., 30 Min., … höchstens 24 Std.); Zähler und Sperrstufe werden mit einem richtigen zweiten Faktor zurückgesetzt.
     */
    private function mfaFail(array &$acc): string
    {
        $acc['mfaFails'] = (int) ($acc['mfaFails'] ?? 0) + 1;
        if ($acc['mfaFails'] >= self::LOCK_AFTER) {
            $k = (int) ($acc['mfaLocks'] ?? 0);
            $acc['lockUntil'] = time() + min(86400, self::LOCK_SECONDS * (2 ** min(7, $k)));
            $acc['mfaLocks'] = $k + 1; $acc['mfaFails'] = 0;
        }
        usleep(random_int(150000, 300000));
        return 'forbidden';
    }
    /**
     * Inaktive Konten (ACC_IDLE_DAYS) löschen.
     * Seit 2.100.0 (SICHERHEIT): Mitgliedschaften in Organisationen werden mit entfernt; Konten, die Admin einer Organisation sind,
     * bleiben bestehen (die Organisation wird über OrgStore::cleanup bereinigt). Ausserdem werden verwaiste Mitgliedschaften
     * (Konto existiert nicht mehr, keine Admin-Rolle) entfernt, damit eine spätere Registrierung sie nicht übernimmt.
     */
    public function cleanupAccounts(): int
    {
        $t = $this->t('accounts'); $n = 0;
        foreach ($this->db->all("SELECT account_key FROM $t WHERE last_seen < ?", [time() - self::ACC_IDLE_DAYS * 86400]) as $r) {
            $key = (string) $r['account_key'];
            $n += (int) $this->db->transaction(function () use ($t, $key) {
                if (!$this->dropOrgRows($key)) return 0;
                return $this->db->exec("DELETE FROM $t WHERE account_key = ?", [$key]);
            });
        }
        try {
            $m = $this->t('org_members');
            foreach ($this->db->all("SELECT m.id FROM $m m LEFT JOIN $t a ON a.account_key = m.account_key WHERE m.account_key <> '' AND m.role <> 'admin' AND a.account_key IS NULL") as $r) {
                $this->db->exec('DELETE FROM ' . $this->t('org_team_members') . ' WHERE member_id = ?', [$r['id']]);
                $this->db->exec("DELETE FROM $m WHERE id = ?", [$r['id']]);
            }
        } catch (\Throwable) { /* Tabellen fehlen (vor 2.46.0) */ }
        return $n;
    }

    /* --- Mail --- */
    private function mailer(): ?Mailer { $m = $this->options['mailer'] ?? null; return $m instanceof Mailer ? $m : null; }
    private function baseUrl(): string { return rtrim((string) ($this->options['baseUrl'] ?? ''), '/'); }
    private function mailEnabled(): bool
    {
        if (($this->options['allowMail'] ?? true) === false) return false;
        $m = $this->mailer();
        return $m !== null && $m->enabled() && preg_match('#\Ahttps?://[A-Za-z0-9.-]+(:\d+)?\z#', $this->baseUrl()) === 1;
    }
    /**
     * Seit 2.13.0 – KOMFORT-KONTO (opt-in, Standard bleibt «maximale Sicherheit»).
     * Beim Komfort-Konto hinterlegt der Server den Wiederherstellungscode verschlüsselt (AES-256-GCM), mit einem Schlüssel
     * aus dem Joomla-Geheimnis (nicht in der Datenbank). So kann er einen Reset-Link per E-Mail senden. Preis: Der Betreiber
     * könnte (mit Datenbank UND Serverkonfiguration) den Tresor entschlüsseln. Konten «mail» und «zk» speichern nie einen Code.
     */
    private function comfortEnabled(): bool
    {
        return ($this->options['allowComfort'] ?? true) !== false && $this->mailEnabled() && \strlen((string) ($this->options['escrowSecret'] ?? '')) >= 16;
    }
    private function escrowKey(string $accKey): string
    {
        return hash_hmac('sha256', 'tsu-escrow-v1|' . $accKey, (string) ($this->options['escrowSecret'] ?? ''), true);
    }
    private function escrowSeal(string $accKey, string $code): string
    {
        $iv = random_bytes(12); $tag = '';
        $ct = openssl_encrypt($code, 'aes-256-gcm', $this->escrowKey($accKey), OPENSSL_RAW_DATA, $iv, $tag, 'tsu-escrow');
        if ($ct === false) throw new ApiException('server_error', 500);
        return Support::b64u($iv . $tag . $ct);
    }
    private function escrowOpen(string $accKey, string $blob): ?string
    {
        $raw = base64_decode(strtr($blob, '-_', '+/') . str_repeat('=', (4 - \strlen($blob) % 4) % 4), true);
        if ($raw === false || \strlen($raw) < 29) return null;
        $pt = openssl_decrypt(substr($raw, 28), 'aes-256-gcm', $this->escrowKey($accKey), OPENSSL_RAW_DATA, substr($raw, 0, 12), substr($raw, 12, 16), 'tsu-escrow');
        return \is_string($pt) && preg_match('/\A[A-Z2-7]{32}\z/D', $pt) === 1 ? $pt : null;
    }
    /** Seit 2.23.0: zusätzlich fr, it, en (additiv; alles andere bleibt Deutsch). */
    private static function lang(array $b): string
    {
        $l = Support::str($b, 'lang');
        return \in_array($l, ['ch', 'fr', 'it', 'en'], true) ? $l : 'de';
    }

    /** Text der Schlüssel-Mail (Deutsch / Schweizerdeutsch). Der Code wird nur hier verwendet und nie gespeichert. */
    public function keyMailText(string $lang, string $user, string $code, bool $comfort = false): array
    {
        // Seit 2.23.0: In FR/IT/EN führt der Link auf die Konto-Seite derselben Sprache (/fr/konto …)
        $pre = \in_array($lang, ['fr', 'it', 'en'], true) ? '/' . $lang : '';
        $link = $this->baseUrl() . $pre . '/konto#key.' . Support::b64u($user) . '.' . $code;
        $pretty = implode('-', str_split($code, 4));
        if ($pre !== '' && ($x = MailTexts::key($lang, $comfort)) !== null) {
            return [$x[0], str_replace(['{link}', '{code}'], [$link, $pretty], $x[1])];
        }
        $T = [
            'de' => ['Dein Schlüssel für terminsuche.ch – bitte aufbewahren',
                "Hallo\n\nDein Konto auf terminsuche.ch ist bereit. Bitte bestätige deine E-Mail-Adresse mit einem Klick:\n\n{link}\n\nBEWAHRE DIESE E-MAIL AUF.\nDer Link oben ist gleichzeitig dein persönlicher Ersatzschlüssel. Falls du dein Passwort vergisst, öffnest du ihn einfach wieder und setzt ein neues Passwort.\n\nWiederherstellungscode (falls der Link nicht funktioniert):\n{code}\n\nWir speichern diesen Schlüssel nicht. Er wurde nur einmal kurz über unseren Server geleitet, um dir diese E-Mail zu senden. Wer diese E-Mail hat, kann ein neues Passwort setzen. Leite sie also nicht weiter.\n\nDu hast kein Konto erstellt? Dann ignoriere diese Nachricht. Ohne Bestätigung wird die Adresse nach 7 Tagen wieder freigegeben.\n\nterminsuche.ch – Du entscheidest. Du hast die Kontrolle."],
            'ch' => ['Din Schlüssel für terminsuche.ch – bitte ufbewahre',
                "Hoi\n\nDis Konto uf terminsuche.ch isch parat. Bitte bestätig dini E-Mail-Adrässe mit eim Klick:\n\n{link}\n\nBEHALT DIE E-MAIL.\nDe Link obe isch glichziitig din persönliche Ersatzschlüssel. Wenn du dis Passwort vergissisch, machsch en eifach wieder uf und setzisch es neus Passwort.\n\nWiderherstelligscode (falls de Link nöd funktioniert):\n{code}\n\nMir speicheret de Schlüssel nöd. Er isch nur einisch churz über eusen Server glaufe, zum dir die E-Mail z schicke. Wer die E-Mail het, cha es neus Passwort setze. Leit si also nöd wiiter.\n\nDu häsch kei Konto erstellt? Denn ignorier die Nachricht. Ohni Bestätigung wird d Adrässe nach 7 Täg wieder freigäh.\n\nterminsuche.ch – Du entscheidisch. Du hesch d Kontrolle."],
        ];
        [$subj, $text] = $T[$lang];
        if ($comfort) {
            // Seit 2.13.0: Komfort-Konto – Hinweis statt «Wir haben diesen Schlüssel nicht gespeichert».
            $text = ['de' => preg_replace('/Wir speichern diesen Schlüssel nicht\..*?Leite sie also nicht weiter\./su', "Du hast das Komfort-Konto gewählt: Der Schlüssel läuft einmal über unseren Server und wird dort verschlüsselt hinterlegt. So kannst du dein Passwort unter «Passwort vergessen» per Link an diese Adresse zurücksetzen. Der Betreiber könnte deine Daten dadurch technisch lesen. Wer diese E-Mail hat, kann ein neues Passwort setzen. Leite sie also nicht weiter.", $text),
                     'ch' => preg_replace('/Mir speicheret de Schlüssel nöd\..*?Leit si also nöd wiiter\./su', "Du häsch s Komfort-Konto gwählt: De Schlüssel louft einisch über eusen Server und wird det verschlüsslet hinterlegt. So chasch dis Passwort unter «Passwort vergässe» per Link a die Adrässe zrugsetze. De Betreiber chönnt dini Date demit technisch läse. Wer die E-Mail het, cha es neus Passwort setze. Leit si also nöd wiiter.", $text)][$lang];
        }
        if ($comfort) {
            // Komfort-Konto: Schlusszeile technisch korrekt (Betreiber könnte entschlüsseln).
            $text = str_replace(['Du entscheidest. Du hast die Kontrolle.', 'Du entscheidisch. Du hesch d Kontrolle.'], ['Du entscheidest: Komfort mit erhöhtem Schweizer Datenschutz – jederzeit umstellbar.', 'Du entscheidisch: Komfort mit erhöhtem Schwiizer Datenschutz – jederziit umstellbar.'], $text);
        }
        return [$subj, str_replace(['{link}', '{code}'], [$link, $pretty], $text)];
    }

    /* --- Konto-Aktionen --- */
    private function accSaltAction(): array
    {
        $b = $this->post('acc', self::RATE_ACC);
        $user = $this->userFromBody($b);
        $key = $this->accKey($user);
        $row = $this->db->one('SELECT data FROM ' . $this->t('accounts') . ' WHERE account_key = ?', [$key]);
        $acc = $row ? json_decode((string) $row['data'], true) : null;
        $salt = \is_array($acc) && \is_string($acc['salt'] ?? null) && $this->curOk($acc, $user)
            ? $acc['salt']
            : Support::b64u(substr(hash_hmac('sha256', 'fake-salt:' . $user, $this->accSalt(), true), 0, 16));
        return [200, ['salt' => $salt]];
    }

    private function accFeatures(): array
    {
        $this->s->requireMethod('GET'); $this->s->rateLimit('f_read', self::RATE_READ);
        return [200, ['mail' => $this->mailEnabled(), 'comfort' => $this->comfortEnabled(), 'mv' => $this->mvActive()]]; // seit 2.144.0: «mv» = Adresse vor der Kontoerstellung bestätigen
    }

    private function accRegister(): array
    {
        $b = $this->post('register', self::RATE_REGISTER);
        $this->s->rateLimit('register_day', self::RATE_REGISTER_DAY, 86400); // seit 2.46.2
        $user = $this->userFromBody($b);
        $withMail = Support::str($b, 'type') === 'mail';
        $now = time();
        $acc = [
            'v' => 1,
            'salt' => self::b64field($b, 'salt', 20, 30),
            'pwHash' => password_hash(self::b64field($b, 'auth', 40, 50), PASSWORD_DEFAULT),
            'recHash' => password_hash(self::b64field($b, 'authRec', 40, 50), PASSWORD_DEFAULT),
            'wrappedPw' => self::b64field($b, 'wrappedPw', 40, self::MAX_WRAPPED),
            'wrappedRec' => self::b64field($b, 'wrappedRec', 40, self::MAX_WRAPPED),
            'vault' => Support::blob($b['vault'] ?? null, self::MAX_VAULT),
            'rev' => 1, 'fails' => 0, 'lockUntil' => 0, 'createdAt' => $now, 'lastSeen' => $now,
        ];
        $code = null; $comfort = false;
        if ($withMail) {
            if (!self::validEmail($user)) throw new ApiException('bad_email');
            if (!$this->mailEnabled()) throw new ApiException('mail_unavailable', 503);
            $code = self::codeField($b);               // nur für den Versand, wird nicht gespeichert
            // Seit 2.144.0 (SICHERHEIT): Adresse vorher per Code oder Link vom Server bestätigt (Nachweis «mailProof»). Ohne Nachweis kein Konto mit E-Mail.
            // BACKWARD COMPATIBILITY: Option «mail_proof» = Nein → wie bisher (Adresse gilt erst nach dem Klick auf den Schlüssel-Link als bestätigt).
            $proved = false;
            if ($this->mvActive()) {
                if (!$this->mvProofOk($user, Support::str($b, 'mailProof'))) throw new ApiException('mail_unverified', 403);
                $proved = true;
            }
            $this->s->rateLimit('mail', self::RATE_MAIL);
            $comfort = ($b['comfort'] ?? false) === true;
            if ($comfort && !$this->comfortEnabled()) throw new ApiException('comfort_unavailable', 503);
            $acc += ['type' => $comfort ? 'comfort' : 'mail', 'verified' => $proved, 'lastMail' => $now] + ($proved ? ['mailOk' => $now] : []);
            if ($comfort) $acc['escrow'] = $this->escrowSeal($this->accKey($user), $code);
        } elseif (!self::validUser($user)) {
            throw new ApiException('bad_user');
        }
        $t = $this->t('accounts');
        if ((int) $this->db->one("SELECT COUNT(*) AS n FROM $t")['n'] >= self::MAX_ACCOUNTS) throw new ApiException('storage_full', 507);
        $this->storageGuard();                                                     // seit 2.100.0
        $this->s->budget('f_bytes_day', \strlen((string) $acc['vault']), self::BUDGET_DAY); // seit 2.100.0
        $key = $this->accKey($user);
        try {
            $this->db->transaction(function () use ($t, $key, $acc, $withMail, $now) {
                $old = $this->db->one("SELECT data FROM $t WHERE account_key = ?" . $this->db->forUpdate(), [$key]);
                if ($old) {
                    // Nie bestätigte E-Mail-Konten geben die Adresse nach 7 Tagen wieder frei.
                    // Seit 2.100.0 (SICHERHEIT): nur noch, wenn das Konto auch seit 7 Tagen nicht mehr benutzt wurde (lastSeen);
                    // ein aktiv genutztes, unbestätigtes Konto wird nicht mehr überschrieben. Mitgliedschaften in Organisationen
                    // werden mit entfernt; ist das Konto Admin einer Organisation, bleibt die Adresse belegt.
                    $o = json_decode((string) $old['data'], true);
                    if ($withMail && \is_array($o) && \in_array($o['type'] ?? '', ['mail', 'comfort'], true) && empty($o['verified'])
                        && (int) ($o['createdAt'] ?? 0) < $now - self::UNVERIFIED_FREE
                        && max((int) ($o['lastSeen'] ?? 0), (int) ($o['createdAt'] ?? 0)) < $now - self::UNVERIFIED_FREE
                        && $this->dropOrgRows($key)) {
                        $this->db->exec("DELETE FROM $t WHERE account_key = ?", [$key]);
                    } else {
                        throw new ApiException('user_taken', 409);
                    }
                }
                $this->db->exec("INSERT INTO $t (account_key, data, last_seen) VALUES (?, ?, ?)", [$key, (string) json_encode($acc, JSON_UNESCAPED_SLASHES), $now]);
            });
        } catch (ApiException $e) { throw $e; }
        catch (\Throwable) { throw new ApiException('user_taken', 409); } // gleichzeitig vergeben
        if ($withMail) {
            [$subj, $text] = $this->keyMailText(self::lang($b), $user, $code, $comfort);
            if (!MailHtml::send($this->mailer(), $user, $subj, $text, self::lang($b), 'account_key')) {
                $this->db->exec("DELETE FROM $t WHERE account_key = ?", [$key]);
                throw new ApiException('mail_failed', 502);
            }
        }
        FormImporter::removeAccountBackup($this->legacyAccDir(), $key);
        return [201, ['ok' => true, 'rev' => 1, 'type' => $withMail ? ($comfort ? 'comfort' : 'mail') : 'zk', 'verified' => !empty($acc['verified'])]];
    }

    private function accLogin(): array
    {
        $b = $this->post('acc', self::RATE_ACC);
        $auth = self::b64field($b, 'auth', 40, 50);
        return [200, $this->accountOp($this->userFromBody($b), function (array &$acc) use ($auth) {
            if ($e = $this->verifyAuth($acc, 'pwHash', $auth, false)) return $e;
            // Seit 2.54.0: mit 2FA erst nach dem zweiten Schritt (acc_mfa_verify); gültiges Token (Sitzung) genügt.
            if (Mfa::enabled($acc) && !$this->mfa($acc)->validToken($acc, Support::str($this->body(), 'mfaTok')) && !$this->pkSession($acc)) return $this->mfa($acc)->challenge($acc, 'pw');
            return ['wrapped' => $acc['wrappedPw'], 'vault' => $acc['vault'], 'rev' => (int) $acc['rev'],
                    'type' => ($acc['type'] ?? 'zk'), 'verified' => !empty($acc['verified']), 'mailOk' => !empty($acc['mailOk'])] + self::pkInfo($acc); // seit 2.133.0: «pk», «pka» nur mit Passkeys; seit 2.144.0: «mailOk»
        })];
    }

    private function accSave(): array
    {
        $b = $this->post('acc', self::RATE_ACC);
        $auth = self::b64field($b, 'auth', 40, 50);
        $vault = Support::blob($b['vault'] ?? null, self::MAX_VAULT);
        $rev = (int) ($b['rev'] ?? 0);
        $conflict = null;
        $res = $this->accountOp($this->userFromBody($b), function (array &$acc) use ($auth, $vault, $rev, &$conflict) {
            if ($e = $this->verifyAuth($acc, 'pwHash', $auth)) return $e;
            if ((int) $acc['rev'] !== $rev) { $conflict = ['vault' => $acc['vault'], 'rev' => (int) $acc['rev']]; return ['conflict' => true]; }
            $acc['vault'] = $vault; $acc['rev'] = (int) $acc['rev'] + 1;
            return ['ok' => true, 'rev' => $acc['rev']];
        });
        if ($conflict) return [409, ['error' => 'conflict'] + $conflict];
        return [200, $res];
    }

    private function newCreds(array $b): array
    {
        return ['salt' => self::b64field($b, 'newSalt', 20, 30), 'auth' => self::b64field($b, 'newAuth', 40, 50), 'wrapped' => self::b64field($b, 'newWrappedPw', 40, self::MAX_WRAPPED)];
    }

    private function accPassword(): array
    {
        $b = $this->post('acc', self::RATE_ACC);
        $auth = self::b64field($b, 'auth', 40, 50); $new = $this->newCreds($b);
        return [200, $this->accountOp($this->userFromBody($b), function (array &$acc) use ($auth, $new, $b) {
            if ($e = $this->verifyAuth($acc, 'pwHash', $auth)) return $e;
            $acc['salt'] = $new['salt']; $acc['pwHash'] = password_hash($new['auth'], PASSWORD_DEFAULT); $acc['wrappedPw'] = $new['wrapped'];
            unset($acc['pend'], $acc['del']); // seit 2.100.0 (SICHERHEIT): offene E-Mail-Änderung verfällt mit dem Passwortwechsel (seit 2.140.0 auch ein offener Löschlink)
            self::pkAfterPassword($acc, $b); // seit 2.133.0: Block «a» der Passkeys erneuern (oder verwerfen)
            return ['ok' => true];
        })];
    }

    private function accRecover(): array
    {
        $b = $this->post('acc', self::RATE_ACC);
        $authRec = self::b64field($b, 'authRec', 40, 50);
        return [200, $this->accountOp($this->userFromBody($b), function (array &$acc) use ($authRec) {
            if ($e = $this->verifyAuth($acc, 'recHash', $authRec, false)) return $e;
            if (Mfa::enabled($acc) && !$this->mfa($acc)->validToken($acc, Support::str($this->body(), 'mfaTok'))) return $this->mfa($acc)->challenge($acc, 'rec');
            return ['wrapped' => $acc['wrappedRec'], 'vault' => $acc['vault'], 'rev' => (int) $acc['rev'], 'type' => ($acc['type'] ?? 'zk')];
        })];
    }

    private function accReset(): array
    {
        $b = $this->post('acc', self::RATE_ACC);
        $authRec = self::b64field($b, 'authRec', 40, 50); $new = $this->newCreds($b);
        return [200, $this->accountOp($this->userFromBody($b), function (array &$acc) use ($authRec, $new, $b) {
            if ($e = $this->verifyAuth($acc, 'recHash', $authRec)) return $e;
            $acc['salt'] = $new['salt']; $acc['pwHash'] = password_hash($new['auth'], PASSWORD_DEFAULT); $acc['wrappedPw'] = $new['wrapped'];
            unset($acc['pend'], $acc['del']); // seit 2.100.0 (SICHERHEIT): offene E-Mail-Änderung verfällt mit dem Zurücksetzen (seit 2.140.0 auch ein offener Löschlink)
            self::pkAfterPassword($acc, $b); // seit 2.133.0
            return ['ok' => true];
        })];
    }

    private function accDelete(): array
    {
        $b = $this->post('acc', self::RATE_ACC);
        $auth = self::b64field($b, 'auth', 40, 50);
        return [200, $this->accountOp($this->userFromBody($b), function (array &$acc) use ($auth) {
            if ($e = $this->verifyAuth($acc, 'pwHash', $auth)) return $e;
            // Seit 2.46.0: Mitgliedschaft in einer Organisation entfernen (Admin-Konten müssen zuerst die Organisation löschen)
            try { if (($this->options['licenses'] ?? null) instanceof LicenseService) $this->orgStore()->dropAccount($this->accKey($this->userFromBody($this->body()))); }
            catch (ApiException $e2) { return $e2->errorCode; }
            catch (\Throwable) { /* Tabellen fehlen (vor dem Update): ignorieren */ }
            $this->pkIndexDrop(Passkey::ids($acc)); // seit 2.133.0: Zuordnung Passkey → Konto entfernen
            // Seit 2.140.0: Verweise «al:» auf dieses Konto (frühere E-Mail-Wechsel) entfernen, damit keine Adresse auf ein später neu erstelltes Konto zeigt.
            try { $this->db->exec('DELETE FROM ' . $this->t('meta') . " WHERE k LIKE 'al:%' AND v = ?", [$this->accKey($this->userFromBody($this->body()))]); } catch (\Throwable) {}
            $acc = null;
            return ['ok' => true];
        })];
    }

    private function accVerify(): array
    {
        $b = $this->post('acc', self::RATE_ACC);
        $authRec = self::b64field($b, 'authRec', 40, 50);
        return [200, $this->accountOp($this->userFromBody($b), function (array &$acc) use ($authRec) {
            if ($e = $this->verifyAuth($acc, 'recHash', $authRec)) return $e;
            $already = !empty($acc['verified']);
            if (\in_array($acc['type'] ?? '', ['mail', 'comfort'], true)) $acc['verified'] = true;
            return ['ok' => true, 'already' => $already];
        })];
    }

    /** Seit 2.13.0: Mail «Passwort zurücksetzen» für Komfort-Konten (Link = persönlicher Schlüssel-Link, wie in der Schlüssel-Mail). */
    public function resetMailText(string $lang, string $user, string $code): array
    {
        $pre = \in_array($lang, ['fr', 'it', 'en'], true) ? '/' . $lang : '';
        $link = $this->baseUrl() . $pre . '/konto#key.' . Support::b64u($user) . '.' . $code;
        if ($pre !== '' && ($x = MailTexts::reset($lang)) !== null) {
            return [$x[0], str_replace('{link}', $link, $x[1])];
        }
        $T = [
            'de' => ['Passwort zurücksetzen – terminsuche.ch',
                "Hallo\n\nFür dein Konto auf terminsuche.ch wurde ein Link zum Zurücksetzen des Passworts angefordert. Öffne ihn und wähle ein neues Passwort:\n\n{link}\n\nDu hast das nicht angefordert? Dann ignoriere diese Nachricht – dein Passwort bleibt unverändert. Leite diese E-Mail nicht weiter: Wer sie hat, kann ein neues Passwort setzen.\n\nterminsuche.ch"],
            'ch' => ['Passwort zrugsetze – terminsuche.ch',
                "Hoi\n\nFür dis Konto uf terminsuche.ch isch en Link zum Passwort zrugsetze aaforderet worde. Mach en uf und wähl es neus Passwort:\n\n{link}\n\nDu häsch das nöd aaforderet? Denn ignorier die Nachricht – dis Passwort bliibt, wie s isch. Leit die E-Mail nöd wiiter: Wer si het, cha es neus Passwort setze.\n\nterminsuche.ch"],
        ];
        [$subj, $text] = $T[$lang];
        return [$subj, str_replace('{link}', $link, $text)];
    }

    /**
     * Seit 2.13.0 (additiv): «Passwort vergessen per E-Mail». Antwortet IMMER gleich (keine Auskunft, ob ein Konto existiert).
     * Gesendet wird nur für Komfort-Konten; alle anderen Konten behalten ihren Schlüssel allein beim Nutzer.
     */
    private function accResetMail(): array
    {
        $b = $this->post('mail', self::RATE_MAIL);
        // Seit 2.100.0 (SICHERHEIT): Tagesgrenze je Client. Bei Überschreitung gleiche Antwort wie immer (keine Auskunft), aber kein Versand.
        try { $this->s->rateLimit('reset_mail_day', self::RATE_RESET_MAIL_DAY, 86400); $dayOk = true; } catch (ApiException) { $dayOk = false; }
        $user = strtolower(trim(Support::str($b, 'user')));
        $send = null;
        if ($dayOk && self::validEmail($user) && $this->comfortEnabled() && $this->mailEnabled()) {
            $accKey = $this->accKey($user);
            try {
                $this->accountOp($user, function (array &$acc) use ($accKey, &$send) {
                    if (($acc['type'] ?? '') !== 'comfort' || !\is_string($acc['escrow'] ?? null)) return 'forbidden';
                    if ((int) ($acc['lastMail'] ?? 0) > time() - self::MAIL_GAP) return 'mail_wait';
                    // Seit 2.100.0 (SICHERHEIT, additives Feld «rmDay» = [Tag, Anzahl]): höchstens RESET_MAIL_ACC_DAY Reset-Mails je Konto und Tag.
                    $day = gmdate('Ymd'); $rd = \is_array($acc['rmDay'] ?? null) ? $acc['rmDay'] : [];
                    $cnt = ($rd[0] ?? '') === $day ? (int) ($rd[1] ?? 0) : 0;
                    if ($cnt >= self::RESET_MAIL_ACC_DAY) return 'mail_wait';
                    $c = $this->escrowOpen($accKey, $acc['escrow']);
                    if ($c === null) return 'forbidden';
                    $acc['lastMail'] = time(); $acc['rmDay'] = [$day, $cnt + 1]; $send = $c;
                    return ['ok' => true];
                });
            } catch (ApiException) { $send = null; }
        }
        if ($send !== null) {
            [$subj, $text] = $this->resetMailText(self::lang($b), $user, $send);
            MailHtml::send($this->mailer(), $user, $subj, $text, self::lang($b), 'account_reset');
        }
        usleep(random_int(100000, 250000));
        return [200, ['ok' => true]];
    }

    /** Base32 (RFC 4648, ohne Füllzeichen) für Einmal-Token. 20 Byte ergeben 32 Zeichen [A-Z2-7] wie die übrigen Codes. */
    private static function b32(string $bin): string
    {
        $abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; $bits = ''; $out = '';
        foreach (str_split($bin) as $c) $bits .= str_pad(decbin(\ord($c)), 8, '0', STR_PAD_LEFT);
        foreach (str_split($bits, 5) as $g) $out .= $abc[bindec(str_pad($g, 5, '0', STR_PAD_RIGHT))];
        return $out;
    }

    /** Mail «Konto löschen bestätigen» (seit 2.140.0): [Betreff, Text]. Der Link trägt Adresse und Token im Fragment (#del.), nie im Pfad. */
    public function deleteMailText(string $lang, string $user, string $token): array
    {
        $pre = \in_array($lang, ['fr', 'it', 'en'], true) ? '/' . $lang : '';
        $link = $this->baseUrl() . $pre . '/konto#del.' . Support::b64u($user) . '.' . $token;
        if ($pre !== '' && ($x = MailTexts::delete($lang)) !== null) return [$x[0], str_replace('{link}', $link, $x[1])];
        $T = [
            'de' => ['Konto löschen bestätigen · terminsuche.ch',
                "Hallo\n\nFür das Konto mit dieser E-Mail-Adresse auf terminsuche.ch wurde die Löschung beantragt. Wenn du das warst, öffne diesen Link und bestätige die Löschung:\n\n{link}\n\nMit der Bestätigung werden dein Konto und alle Passkeys endgültig gelöscht. Danach kannst du mit derselben Adresse ein neues Konto erstellen. Deine Umfragen und Terminsuchen bleiben bis zu ihrem Ablauf bestehen. Du kannst sie aber nicht mehr verwalten, weil die gespeicherten Admin-Links mit dem Konto verschwinden.\n\nDer Link ist eine Stunde gültig und funktioniert nur einmal.\n\nDu hast das nicht beantragt? Dann ignoriere diese Nachricht. Dein Konto bleibt unverändert. Leite diese E-Mail nicht weiter. Wer sie hat, kann dein Konto löschen.\n\nterminsuche.ch"],
            'ch' => ['Konto lösche bestätige · terminsuche.ch',
                "Hoi\n\nFür s Konto mit dere E-Mail-Adrässe uf terminsuche.ch isch d Löschig beantragt worde. Wenn du das gsi bisch, mach de Link uf und bestätig d Löschig:\n\n{link}\n\nMit de Bestätigung wärded dis Konto und alli Passkeys endgültig glöscht. Danach chasch mit dere glichlige Adrässe es neus Konto erstelle. Dini Umfrage und Terminsuechi blibed bis zum Ablauf bestah. Du chasch si aber nüme verwalte, will die gspeicherete Admin-Links mit em Konto verschwinded.\n\nDe Link isch en Stund gültig und funktioniert nur einisch.\n\nDu häsch das nöd beantragt? Denn ignorier die Nachricht. Dis Konto blibt, wie s isch. Leit die E-Mail nöd wiiter. Wer si het, cha dis Konto lösche.\n\nterminsuche.ch"],
        ];
        [$subj, $text] = $T[$lang] ?? $T['de'];
        return [$subj, str_replace('{link}', $link, $text)];
    }

    /**
     * Seit 2.140.0 (additiv): «Konto per E-Mail-Bestätigung löschen» für Personen, die Passwort UND Ersatzschlüssel verloren haben.
     * Schritt 1 (nicht angemeldet): sendet einen Löschlink an die Adresse. Antwortet IMMER gleich (keine Auskunft, ob ein Konto existiert).
     * Gesendet wird nur an Konten mit E-Mail-Adresse (Typ mail/comfort). Das Token liegt nur als SHA-256 im Konto (additives Feld «del» = [h, e]),
     * gilt DEL_MAIL_TTL Sekunden und einmal. ZERO-KNOWLEDGE: Es wird kein Schlüssel und nichts Entschlüsseltes gebraucht, nur der Datensatz entfällt.
     * BACKWARD COMPATIBILITY: neue Aktionen und optionale Felder «del», «dlDay», bestehende Konten und Antworten unverändert.
     */
    private function accDelMail(): array
    {
        $b = $this->post('mail', self::RATE_MAIL);
        try { $this->s->rateLimit('del_mail_day', self::RATE_RESET_MAIL_DAY, 86400); $dayOk = true; } catch (ApiException) { $dayOk = false; }
        $user = strtolower(trim(Support::str($b, 'user')));
        $send = null;
        if ($dayOk && self::validEmail($user) && $this->mailEnabled()) {
            try {
                $this->accountOp($user, function (array &$acc) use (&$send) {
                    if (!\in_array($acc['type'] ?? '', ['mail', 'comfort'], true)) return 'forbidden';
                    if ((int) ($acc['lastMail'] ?? 0) > time() - self::MAIL_GAP) return 'mail_wait';
                    $day = gmdate('Ymd'); $dd = \is_array($acc['dlDay'] ?? null) ? $acc['dlDay'] : [];
                    $cnt = ($dd[0] ?? '') === $day ? (int) ($dd[1] ?? 0) : 0;
                    if ($cnt >= self::DEL_MAIL_ACC_DAY) return 'mail_wait';
                    $tok = self::b32(random_bytes(20));
                    $acc['del'] = ['h' => hash('sha256', $tok), 'e' => time() + self::DEL_MAIL_TTL];
                    $acc['lastMail'] = time(); $acc['dlDay'] = [$day, $cnt + 1];
                    $send = $tok;
                    return ['ok' => true];
                });
            } catch (ApiException) { $send = null; }
        }
        if ($send !== null) {
            [$subj, $text] = $this->deleteMailText(self::lang($b), $user, $send);
            if (!MailHtml::send($this->mailer(), $user, $subj, $text, self::lang($b), 'account_delete')) {
                // Versand fehlgeschlagen: Token wieder verwerfen. Die Antwort bleibt gleich, damit nichts über das Konto verraten wird.
                try { $this->accountOp($user, function (array &$acc) { unset($acc['del']); $acc['lastMail'] = 0; return ['ok' => true]; }); } catch (ApiException) {}
            }
        }
        usleep(random_int(100000, 250000));
        return [200, ['ok' => true]];
    }

    /**
     * Seit 2.140.0 (additiv), Schritt 2 (Link aus der Mail, nicht angemeldet): Konto endgültig löschen. Body: user (Adresse), code (Token).
     * Löscht den Konto-Datensatz (Tresor, Passkeys, 2FA, Komfort-Hinterlegung), die Passkey-Zuordnung und die Mitgliedschaften in Organisationen.
     * Admins einer Organisation werden abgewiesen (org_admin), wie bei acc_delete. Umfragen und Terminsuchen bleiben bis zum Ablauf bestehen.
     * Verweise «al:» auf dieses Konto (frühere E-Mail-Wechsel) werden mit entfernt, damit keine Adresse auf ein später neu erstelltes Konto zeigt.
     * Bewusst ohne 2FA-Nachweis: Der Weg ist für Personen gedacht, die Passwort, Ersatzschlüssel und 2FA nicht mehr haben (Entscheid Variante A, 30.11.2026).
     */
    private function accDelConfirm(): array
    {
        $b = $this->post('acc', self::RATE_ACC);
        $user = strtolower(trim(Support::str($b, 'user')));
        if (!self::validEmail($user)) throw new ApiException('forbidden', 403);
        $h = hash('sha256', self::codeField($b));
        return [200, $this->accountOp($user, function (array &$acc) use ($h, $user) {
            $d = \is_array($acc['del'] ?? null) ? $acc['del'] : null;
            if (!\in_array($acc['type'] ?? '', ['mail', 'comfort'], true) || !$d || (int) ($d['e'] ?? 0) < time() || !hash_equals((string) ($d['h'] ?? ''), $h)) return 'forbidden';
            $key = $this->accKey($user);
            try { if (($this->options['licenses'] ?? null) instanceof LicenseService) $this->orgStore()->dropAccount($key); }
            catch (ApiException $e2) { return $e2->errorCode; }
            catch (\Throwable) { /* Tabellen fehlen (vor dem Update): ignorieren */ }
            $this->pkIndexDrop(Passkey::ids($acc));
            try { $this->db->exec('DELETE FROM ' . $this->t('meta') . " WHERE k LIKE 'al:%' AND v = ?", [$key]); } catch (\Throwable) {}
            $acc = null;
            return ['ok' => true];
        })];
    }

    /* ======================= E-Mail-Adresse bestätigen (seit 2.144.0) =======================
     * Auftrag des Inhabers 30.11.2026 (Befund 1 der Sicherheitsanalyse vom 29.11.2026): Bisher wählte der BROWSER den Code der Bestätigungs-Mail selbst.
     * Er konnte die Adresse also ohne Zugriff auf das Postfach als bestätigt melden. Neu erzeugt der SERVER einen Einmal-Code (6 Ziffern) und einen Link.
     * Beides geht nur per Mail an die Adresse. Erst der richtige Code oder der Klick auf den Link liefert einen kurzlebigen Nachweis («mailProof»).
     *  - mv_send   {email, lang}        → {ok, req}  sendet Code und Link (Antwort immer gleich, verrät nichts über Konten)
     *  - mv_check  {req, email, code}   → {proof}    Code aus der Mail prüfen (max. MV_TRIES Versuche je Anforderung)
     *  - mv_link   {id, tok}            → {ok}       Link aus der Mail (anderer Tab/anderes Gerät) markiert die Anforderung als bestätigt
     *  - mv_status {req, email}         → {proof} oder {pending}  der wartende Tab holt den Nachweis ab, sobald der Link geöffnet wurde
     *  - acc_mail_ok {user, auth, mailProof} → {ok}  bestehendes Konto (angemeldet) als bestätigt markieren (Feld «mailOk»)
     * Gespeichert wird nur in der Tabelle meta («mv:<id>»): HMAC der Adresse, HMAC von Code und Link-Token, Ablauf, Versuche, Status. Nie die Adresse im Klartext.
     * Der Nachweis ist zustandslos: «p1.<Ablauf>.<HMAC(Adresse|Ablauf)>», MV_PROOF_TTL Sekunden gültig und an die Adresse gebunden.
     * ZERO-KNOWLEDGE unverändert: Es geht um den Besitz des Postfachs. Tresor, Schlüssel und Wiederherstellungscode bleiben wie bisher im Browser.
     * BACKWARD COMPATIBILITY: nur neue Aktionen und optionale Felder («mailOk» im Konto). Option «mail_proof» (Standard Ja) ist der Notausschalter:
     * Nein = Verhalten wie 2.140.0. Bestehende Konten bleiben gültig. Sie bestätigen nur beim Kauf und beim Beitritt per Code (Entscheid des Inhabers).
     */
    public const MV_TTL        = 900;   // Gültigkeit von Code und Link (Sekunden)
    public const MV_TRIES      = 5;     // Fehlversuche je Anforderung
    public const MV_PROOF_TTL  = 1800;  // Gültigkeit des Nachweises (Sekunden)
    public const MV_GAP        = 60;    // Mindestabstand zwischen zwei Mails an dieselbe Adresse
    public const MV_ADDR_DAY   = 8;     // Mails je Adresse und Tag
    public const RATE_MV       = 5;     // Anforderungen je Client und Minute
    public const RATE_MV_DAY   = 20;    // Anforderungen je Client und Tag
    public const RATE_MV_CHECK = 20;    // Code-/Link-Prüfungen je Client und Minute
    public const RATE_MV_POLL  = 40;    // Statusabfragen je Client und Minute (der wartende Tab fragt alle 4 s)

    /** Ist die Pflicht-Bestätigung aktiv? (Option «mail_proof», nur mit Mail-Versand sinnvoll) */
    public function mvActive(): bool
    {
        return ($this->options['mailProof'] ?? true) !== false && $this->mailEnabled();
    }
    private function mvMac(string $what, string $v): string { return hash_hmac('sha256', $what . '|' . $v, $this->s->secret('mv_secret')); }
    private static function mvId(string $req): string { return substr(hash('sha256', 'mvreq|' . $req), 0, 40); }
    private static function mvReq(array $b): string
    {
        $r = Support::str($b, 'req');
        if (preg_match('/\A[A-Za-z0-9_-]{24}\z/D', $r) !== 1) throw new ApiException('mv_expired', 410);
        return $r;
    }
    private function mvEmail(array $b, string $k = 'email'): string
    {
        $e = strtolower(trim(Support::str($b, $k)));
        if (!self::validEmail($e)) throw new ApiException('bad_email');
        return $e;
    }
    private function mvLoad(string $id): ?array
    {
        $r = $this->db->one('SELECT v FROM ' . $this->t('meta') . ' WHERE k = ?', ['mv:' . $id]);
        $d = $r ? json_decode((string) $r['v'], true) : null;
        return \is_array($d) ? $d : null;
    }
    private function mvSave(string $id, array $d): void
    {
        $this->db->exec('UPDATE ' . $this->t('meta') . ' SET v = ? WHERE k = ?', [(string) json_encode($d, JSON_UNESCAPED_SLASHES), 'mv:' . $id]);
    }
    /** Abgelaufene Anforderungen entfernen (gelegentlich, höchstens 500 je Lauf) */
    private function mvCleanup(): void
    {
        try {
            $m = $this->t('meta'); $now = time();
            foreach ($this->db->all("SELECT k, v FROM $m WHERE k LIKE 'mv:%' OR k LIKE 'mva:%' LIMIT 500") as $r) {
                $d = json_decode((string) $r['v'], true);
                $exp = !\is_array($d) ? 0 : (str_starts_with((string) $r['k'], 'mva:') ? (int) ($d['t'] ?? 0) + 86400 : (int) ($d['x'] ?? 0));
                if ($exp < $now - 60) $this->db->exec("DELETE FROM $m WHERE k = ?", [$r['k']]);
            }
        } catch (\Throwable) { /* Aufräumen ist best effort */ }
    }
    /** Nachweis ausstellen bzw. prüfen (an die Adresse gebunden, zustandslos) */
    public function mvProof(string $email): string
    {
        $e = time() + self::MV_PROOF_TTL;
        return 'p1.' . $e . '.' . Support::b64u(hash_hmac('sha256', 'mvp|' . strtolower($email) . '|' . $e, $this->s->secret('mv_secret'), true));
    }
    public function mvProofOk(string $email, string $proof): bool
    {
        if (preg_match('/\Ap1\.(\d{10})\.([A-Za-z0-9_-]{43})\z/D', $proof, $m) !== 1 || (int) $m[1] < time() || (int) $m[1] > time() + self::MV_PROOF_TTL + 60) return false;
        return hash_equals(Support::b64u(hash_hmac('sha256', 'mvp|' . strtolower(trim($email)) . '|' . $m[1], $this->s->secret('mv_secret'), true)), $m[2]);
    }

    /** Mail «E-Mail-Adresse bestätigen»: [Betreff, Text]. Code allein auf einer Zeile (MailHtml zeigt ihn als Block), Link allein auf einer Zeile (Knopf). */
    public function verifyMailText(string $lang, string $code, string $id, string $tok): array
    {
        $pre = \in_array($lang, ['fr', 'it', 'en'], true) ? '/' . $lang : '';
        $link = $this->baseUrl() . $pre . '/konto#mv.' . $id . '.' . $tok;
        $pretty = substr($code, 0, 3) . ' ' . substr($code, 3);
        $T = [
            'de' => ['Bestätige deine E-Mail-Adresse · terminsuche.ch',
                "Hallo\n\nBitte bestätige, dass diese E-Mail-Adresse dir gehört. Gib dazu diesen Code auf terminsuche.ch ein:\n\n{code}\n\nOder öffne diesen Link:\n\n{link}\n\nDer Code und der Link gelten 15 Minuten. Danach kannst du einen neuen Code anfordern.\n\nDu hast das nicht angefordert? Dann ignoriere diese Nachricht. Ohne Bestätigung passiert nichts.\n\nterminsuche.ch"],
            'ch' => ['Bestätig dini E-Mail-Adrässe · terminsuche.ch',
                "Hoi\n\nBitte bestätig, dass die E-Mail-Adrässe dir ghört. Gib dezue dä Code uf terminsuche.ch ii:\n\n{code}\n\nOder mach dä Link uf:\n\n{link}\n\nDe Code und de Link gälted 15 Minute. Denn chasch en neue Code aafordere.\n\nDu häsch das nöd aagforderet? Denn ignorier die Nachricht. Ohni Bestätigung passiert nüt.\n\nterminsuche.ch"],
            'fr' => ['Confirme ton adresse e-mail · terminsuche.ch',
                "Bonjour\n\nConfirme que cette adresse e-mail t’appartient. Saisis ce code sur terminsuche.ch :\n\n{code}\n\nOu ouvre ce lien :\n\n{link}\n\nLe code et le lien sont valables 15 minutes. Ensuite, tu peux demander un nouveau code.\n\nTu n’as rien demandé ? Ignore simplement ce message. Sans confirmation, rien ne se passe.\n\nterminsuche.ch"],
            'it' => ['Conferma il tuo indirizzo e-mail · terminsuche.ch',
                "Ciao\n\nConferma che questo indirizzo e-mail è tuo. Inserisci questo codice su terminsuche.ch:\n\n{code}\n\nOppure apri questo link:\n\n{link}\n\nIl codice e il link sono validi 15 minuti. Poi puoi richiedere un nuovo codice.\n\nNon hai richiesto nulla? Ignora questo messaggio. Senza conferma non succede nulla.\n\nterminsuche.ch"],
            'en' => ['Confirm your e-mail address · terminsuche.ch',
                "Hello\n\nPlease confirm that this e-mail address belongs to you. Enter this code on terminsuche.ch:\n\n{code}\n\nOr open this link:\n\n{link}\n\nThe code and the link are valid for 15 minutes. After that you can request a new code.\n\nYou did not request this? Just ignore this message. Nothing happens without confirmation.\n\nterminsuche.ch"],
        ];
        [$subj, $text] = $T[$lang] ?? $T['de'];
        return [$subj, str_replace(['{code}', '{link}'], [$pretty, $link], $text)];
    }

    private function mvSend(): array
    {
        $b = $this->post('mv', self::RATE_MV);
        $this->s->rateLimit('mv_day', self::RATE_MV_DAY, 86400);
        if (!$this->mailEnabled()) throw new ApiException('mail_unavailable', 503);
        $email = $this->mvEmail($b);
        if (random_int(1, 20) === 1) $this->mvCleanup();
        $req = Support::b64u(random_bytes(18));
        $id = self::mvId($req);
        // Abstand und Tageszahl je Adresse (nur HMAC der Adresse gespeichert). Zu früh: gleiche Antwort mit Wartezeit, keine Mail.
        $ak = 'mva:' . substr($this->mvMac('addr', $email), 0, 58);
        $m = $this->t('meta'); $now = time(); $day = gmdate('Ymd'); $wait = 0;
        $this->db->transaction(function () use ($m, $ak, $now, $day, &$wait) {
            $r = $this->db->one("SELECT v FROM $m WHERE k = ?" . $this->db->forUpdate(), [$ak]);
            $d = $r ? json_decode((string) $r['v'], true) : null;
            $d = \is_array($d) ? $d : [];
            $cnt = ($d['day'] ?? '') === $day ? (int) ($d['n'] ?? 0) : 0;
            if ((int) ($d['t'] ?? 0) > $now - self::MV_GAP) { $wait = self::MV_GAP - ($now - (int) $d['t']); return; }
            if ($cnt >= self::MV_ADDR_DAY) { $wait = -1; return; }
            $v = (string) json_encode(['t' => $now, 'day' => $day, 'n' => $cnt + 1]);
            if ($r) $this->db->exec("UPDATE $m SET v = ? WHERE k = ?", [$v, $ak]);
            else $this->db->exec("INSERT INTO $m (k, v) VALUES (?, ?)", [$ak, $v]);
        });
        if ($wait > 0) throw new ApiException('mail_wait', 429, ['Retry-After' => (string) $wait], ['wait' => $wait]);
        if ($wait < 0) throw new ApiException('rate_limited', 429);
        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        $tok = self::b32(random_bytes(20));
        $this->db->exec("INSERT INTO $m (k, v) VALUES (?, ?)", ['mv:' . $id, (string) json_encode([
            'e' => $this->mvMac('addr', $email), 'c' => $this->mvMac('code|' . $id, $code), 'l' => $this->mvMac('link|' . $id, $tok),
            'x' => $now + self::MV_TTL, 'n' => 0, 'ok' => 0,
        ], JSON_UNESCAPED_SLASHES)]);
        [$subj, $text] = $this->verifyMailText(self::lang($b), $code, $id, $tok);
        if (!MailHtml::send($this->mailer(), $email, $subj, $text, self::lang($b), 'account_verify')) {
            $this->db->exec("DELETE FROM $m WHERE k = ?", ['mv:' . $id]);
            $this->db->exec("DELETE FROM $m WHERE k = ?", [$ak]); // kein Versand: nicht als gesendet zählen
            throw new ApiException('mail_failed', 502);
        }
        return [200, ['ok' => true, 'req' => $req, 'ttl' => self::MV_TTL]];
    }

    private function mvCheck(): array
    {
        $b = $this->post('mv_chk', self::RATE_MV_CHECK);
        $req = self::mvReq($b); $email = $this->mvEmail($b); $id = self::mvId($req);
        $code = preg_replace('/\D/', '', Support::str($b, 'code')) ?? '';
        $m = $this->t('meta');
        $res = $this->db->transaction(function () use ($m, $id, $email, $code) {
            $r = $this->db->one("SELECT v FROM $m WHERE k = ?" . $this->db->forUpdate(), ['mv:' . $id]);
            $d = $r ? json_decode((string) $r['v'], true) : null;
            if (!\is_array($d) || (int) ($d['x'] ?? 0) < time() || !hash_equals((string) ($d['e'] ?? ''), $this->mvMac('addr', $email))) return 'mv_expired';
            if (!empty($d['ok'])) return 'ok';
            if ((int) ($d['n'] ?? 0) >= self::MV_TRIES) return 'mv_locked';
            if (\strlen($code) === 6 && hash_equals((string) ($d['c'] ?? ''), $this->mvMac('code|' . $id, $code))) { $d['ok'] = 1; $this->mvSave($id, $d); return 'ok'; }
            $d['n'] = (int) ($d['n'] ?? 0) + 1; $this->mvSave($id, $d);
            return $d['n'] >= self::MV_TRIES ? 'mv_locked' : 'mv_wrong:' . (self::MV_TRIES - $d['n']);
        });
        if ($res === 'ok') return [200, ['ok' => true, 'proof' => $this->mvProof($email)]];
        $this->s->rateLimit('acc_fail', self::RATE_ACC_FAIL);
        if (str_starts_with($res, 'mv_wrong:')) throw new ApiException('mv_wrong', 400, [], ['left' => (int) substr($res, 9)]);
        throw new ApiException($res, $res === 'mv_locked' ? 429 : 410);
    }

    private function mvLink(): array
    {
        $b = $this->post('mv_chk', self::RATE_MV_CHECK);
        $id = Support::str($b, 'id'); $tok = strtoupper(Support::str($b, 'tok'));
        if (preg_match('/\A[a-f0-9]{40}\z/D', $id) !== 1 || preg_match('/\A[A-Z2-7]{32}\z/D', $tok) !== 1) throw new ApiException('mv_expired', 410);
        $m = $this->t('meta');
        $ok = $this->db->transaction(function () use ($m, $id, $tok) {
            $r = $this->db->one("SELECT v FROM $m WHERE k = ?" . $this->db->forUpdate(), ['mv:' . $id]);
            $d = $r ? json_decode((string) $r['v'], true) : null;
            if (!\is_array($d) || (int) ($d['x'] ?? 0) < time() || !hash_equals((string) ($d['l'] ?? ''), $this->mvMac('link|' . $id, $tok))) return false;
            if (empty($d['ok'])) { $d['ok'] = 1; $this->mvSave($id, $d); }
            return true;
        });
        if (!$ok) { $this->s->rateLimit('f_miss', self::RATE_MISS); throw new ApiException('mv_expired', 410); }
        return [200, ['ok' => true]];
    }

    private function mvStatus(): array
    {
        $b = $this->post('mv_poll', self::RATE_MV_POLL);
        $req = self::mvReq($b); $email = $this->mvEmail($b);
        $d = $this->mvLoad(self::mvId($req));
        if (!$d || (int) ($d['x'] ?? 0) < time() || !hash_equals((string) ($d['e'] ?? ''), $this->mvMac('addr', $email))) throw new ApiException('mv_expired', 410);
        return [200, !empty($d['ok']) ? ['ok' => true, 'proof' => $this->mvProof($email)] : ['pending' => true]];
    }

    /** Bestehendes Konto (angemeldet, mit 2FA wie acc_login) als bestätigt markieren. Body: user, auth, [mfaTok], mailProof. */
    private function accMailOk(): array
    {
        $b = $this->post('acc', self::RATE_ACC);
        $user = $this->userFromBody($b);
        $auth = self::b64field($b, 'auth', 40, 50);
        if (!self::validEmail($user) || !$this->mvProofOk($user, Support::str($b, 'mailProof'))) throw new ApiException('mail_unverified', 403);
        return [200, $this->accountOp($user, function (array &$acc) use ($auth) {
            if ($e = $this->verifyAuth($acc, 'pwHash', $auth)) return $e;
            if (!\in_array($acc['type'] ?? '', ['mail', 'comfort'], true)) return 'forbidden';
            $acc['mailOk'] = time(); $acc['verified'] = true;
            return ['ok' => true];
        })];
    }

    /**
     * Seit 2.137.0 – KONTO-PFLICHT BEI DER BESTELLUNG (Entscheid des Inhabers 29.11.2026): Eine Premium-Bestellung verlangt einen Nachweis
     * für ein Komfort-Konto, damit Kundinnen und Kunden ihr Passwort selbst per Reset-Link zurücksetzen können (weniger Supportanfragen).
     * $in = ['user' => E-Mail des Kontos, 'auth' => Anmelde-Nachweis (wie acc_login), 'mfaTok' => optional]. Passwort und Schlüssel bleiben im Browser;
     * der Server prüft nur den bestehenden Anmelde-Nachweis (gleiche Sperre/Verzögerung/2FA wie acc_login) und die Kontoart.
     * Die Konto-Adresse muss der Rechnungsadresse der Bestellung entsprechen: Der Reset-Link geht an diese Adresse (Schutz vor Tippfehlern/fremden Adressen).
     * Rückgabe: null = in Ordnung, sonst ApiException (account_required, account_email_mismatch, forbidden, locked, mfa_required, account_not_comfort, comfort_unavailable).
     * BACKWARD COMPATIBILITY: nur lesend (ausser den bekannten Fehlversuch-Zählern); keine neuen Felder, bestehende Konten unverändert.
     */
    public function requireComfortAccount(array $in, string $orderEmail): void
    {
        $user = strtolower(trim(Support::str($in, 'user')));
        $auth = Support::str($in, 'auth');
        if ($user === '' || $auth === '') throw new ApiException('account_required', 403);
        if (!self::validEmail($user)) throw new ApiException('account_not_comfort', 403); // Konten ohne E-Mail können nie zurückgesetzt werden
        if (!hash_equals(strtolower(trim($orderEmail)), $user)) throw new ApiException('account_email_mismatch', 403);
        if (!$this->comfortEnabled()) throw new ApiException('comfort_unavailable', 503);
        $this->body = $in + ['user' => $user]; // für die 2FA-Prüfung (mfaTok) und die Adressauflösung
        $authB64 = self::b64field(['auth' => $auth], 'auth', 40, 50);
        $proof = Support::str($in, 'mailProof');
        $this->accountOp($user, function (array &$acc) use ($authB64, $user, $proof) {
            if ($e = $this->verifyAuth($acc, 'pwHash', $authB64)) return $e;
            if (($acc['type'] ?? 'zk') !== 'comfort' || !\is_string($acc['escrow'] ?? null)) return 'account_not_comfort';
            // Seit 2.144.0: Kauf nur mit vom Server bestätigter Adresse. Fehlt die Bestätigung (ältere Konten), genügt ein gültiger Nachweis im Kontonachweis («mailProof»).
            if ($this->mvActive() && empty($acc['mailOk'])) {
                if (!$this->mvProofOk($user, $proof)) return 'mail_unverified';
                $acc['mailOk'] = time(); $acc['verified'] = true;
            }
            return ['ok' => true];
        });
    }

    private function accKeyMail(): array
    {
        $b = $this->post('mail', self::RATE_MAIL);
        $user = $this->userFromBody($b);
        if (!self::validEmail($user)) throw new ApiException('bad_email');
        if (!$this->mailEnabled()) throw new ApiException('mail_unavailable', 503);
        $auth = self::b64field($b, 'auth', 40, 50);
        $code = self::codeField($b);
        $rec = ['hash' => password_hash(self::b64field($b, 'authRec', 40, 50), PASSWORD_DEFAULT), 'wrapped' => self::b64field($b, 'wrappedRec', 40, self::MAX_WRAPPED)];
        $old = null; $comfortNow = false;
        $accKey = $this->accKey($user);
        $this->accountOp($user, function (array &$acc) use ($auth, $rec, &$old, $b, $code, $accKey, &$comfortNow) {
            if ($e = $this->verifyAuth($acc, 'pwHash', $auth)) return $e;
            if ((int) ($acc['lastMail'] ?? 0) > time() - self::MAIL_GAP) return 'mail_wait';
            // Seit 2.13.0: «comfort» im Body stellt den Modus um; ohne Angabe bleibt der bisherige Modus (Code wird rotiert).
            $comfortNow = \array_key_exists('comfort', $b) ? ($b['comfort'] === true) : (($acc['type'] ?? '') === 'comfort');
            if ($comfortNow && !$this->comfortEnabled()) return 'comfort_unavailable';
            $old = [$acc['recHash'] ?? null, $acc['wrappedRec'] ?? null, $acc['type'] ?? 'mail', $acc['escrow'] ?? null];
            // LEGACY NORMALIZATION: Reste früher Testkonten (verifyHash/resetHash) werden entfernt.
            unset($acc['escrow'], $acc['verifyHash'], $acc['verifyExp'], $acc['resetHash'], $acc['resetExp']);
            $acc['type'] = $comfortNow ? 'comfort' : 'mail'; $acc['recHash'] = $rec['hash']; $acc['wrappedRec'] = $rec['wrapped']; $acc['lastMail'] = time();
            unset($acc['pend'], $acc['del']); // seit 2.100.0 (SICHERHEIT): neuer Ersatzschlüssel, offene E-Mail-Änderung verfällt (seit 2.140.0 auch ein offener Löschlink)
            if ($comfortNow) $acc['escrow'] = $this->escrowSeal($accKey, $code);
            return ['ok' => true];
        });
        [$subj, $text] = $this->keyMailText(self::lang($b), $user, $code, $comfortNow);
        if (!MailHtml::send($this->mailer(), $user, $subj, $text, self::lang($b), 'account_key')) {
            // Versand fehlgeschlagen → alten Code wiederherstellen, damit die alte Mail gültig bleibt.
            $this->accountOp($user, function (array &$acc) use ($old) {
                if ($old[0] !== null) { $acc['recHash'] = $old[0]; $acc['wrappedRec'] = $old[1]; $acc['type'] = $old[2]; unset($acc['escrow']); if ($old[3] !== null) $acc['escrow'] = $old[3]; }
                $acc['lastMail'] = 0;
                return ['ok' => true];
            });
            throw new ApiException('mail_failed', 502);
        }
        return [200, ['ok' => true]];
    }

    /* ======================= E-Mail-Adresse ändern (seit 2.64.0) =======================
     * Zweistufig: (1) angemeldet (Passwort + ggf. 2FA) wird die neue Adresse angefordert; die Bestätigungs-Mail geht an die NEUE Adresse.
     * (2) Erst der Klick auf den Link dort wechselt die Adresse. Der Server speichert die neue Adresse nie im Klartext: im Konto liegen nur
     * ein HMAC der Adresse, der Hash des Bestätigungs-Codes, die neu abgeleiteten Wiederherstellungsdaten und das Ablaufdatum (24 Std.).
     * Der Konto-Schlüssel bleibt gleich (Alias), deshalb bleiben Passwort, Tresor, Organisation, 2FA und Passkeys unverändert.
     * Die Wiederherstellungsdaten hängen an der Adresse; sie werden mit dem neuen Code neu erzeugt (Code steht in der Bestätigungs-Mail). */
    public const EMAIL_CHANGE_TTL = 86400;

    public function emailChangeMailText(string $lang, string $newUser, string $accKey, string $code, string $nonce = ''): array
    {
        $pre = \in_array($lang, ['fr', 'it', 'en'], true) ? '/' . $lang : '';
        $link = $this->baseUrl() . $pre . '/konto#chg.' . $accKey . '.' . Support::b64u($newUser) . '.' . $code . ($nonce !== '' ? '.' . $nonce : ''); // seit 2.144.0: Server-Nonce
        $pretty = implode('-', str_split($code, 4));
        if ($pre !== '' && ($x = MailTexts::emailChange($lang)) !== null) return [$x[0], str_replace(['{link}', '{code}'], [$link, $pretty], $x[1])];
        $T = [
            'de' => ['Bestätige deine neue E-Mail-Adresse – terminsuche.ch',
                "Hallo\n\nJemand hat beantragt, die E-Mail-Adresse deines Kontos auf terminsuche.ch auf diese Adresse zu ändern. Um die Änderung zu bestätigen, öffne diesen Link:\n\n{link}\n\nSolange du ihn nicht öffnest, ändert sich nichts: Du meldest dich weiterhin mit der alten Adresse an. Nach der Bestätigung meldest du dich mit dieser neuen Adresse an; Passwort, Umfragen und Organisation bleiben unverändert. Der Link ist 24 Stunden gültig.\n\nBEWAHRE DIESE E-MAIL AUF. Der Link oben ist gleichzeitig dein persönlicher Ersatzschlüssel für diese Adresse. Wiederherstellungscode (falls der Link nicht funktioniert):\n{code}\n\nDu hast das nicht beantragt? Dann ignoriere diese Nachricht – es wird nichts geändert. Leite diese E-Mail nicht weiter: Wer sie hat, kann das Passwort zurücksetzen.\n\nterminsuche.ch"],
            'ch' => ['Bestätig dini neu E-Mail-Adrässe – terminsuche.ch',
                "Hoi\n\nJemand het beantragt, d E-Mail-Adrässe vo dim Konto uf terminsuche.ch uf die Adrässe z ändere. Zum d Änderig bestätige, mach dä Link uf:\n\n{link}\n\nSolang du en nöd ufmachsch, ändert sich nüt: Du meldisch dich wiiterhin mit de alte Adrässe aa. Nach de Bestätigung meldisch dich mit dere neue Adrässe aa; Passwort, Umfrage und Organisation blibed glich. De Link isch 24 Stund gültig.\n\nBEHALT DIE E-MAIL. De Link obe isch glichziitig din persönliche Ersatzschlüssel für die Adrässe. Widerherstelligscode (falls de Link nöd funktioniert):\n{code}\n\nDu häsch das nöd beantragt? Denn ignorier die Nachricht – es wird nüt gänderet. Leit die E-Mail nöd wiiter: Wer si het, cha s Passwort zrugsetze.\n\nterminsuche.ch"],
        ];
        [$subj, $text] = $T[$lang] ?? $T['de'];
        return [$subj, str_replace(['{link}', '{code}'], [$link, $pretty], $text)];
    }

    /** Schritt 1 (angemeldet): neue Adresse anfordern. Body: user, auth, [mfaTok], newUser, code, authRec, wrappedRec, lang. */
    private function accEmailChange(): array
    {
        $b = $this->post('mail', self::RATE_MAIL);
        $this->s->rateLimit('mail_day', self::RATE_MAIL_DAY, 86400);
        $user = $this->userFromBody($b);
        $new = strtolower(trim(Support::str($b, 'newUser')));
        if (!self::validEmail($user)) throw new ApiException('forbidden', 403); // nur E-Mail-Konten haben eine Adresse
        if (!self::validEmail($new)) throw new ApiException('bad_email');
        if ($new === $user) throw new ApiException('same_email', 409);
        if (!$this->mailEnabled()) throw new ApiException('mail_unavailable', 503);
        $auth = self::b64field($b, 'auth', 40, 50);
        $code = self::codeField($b);
        $recHash = password_hash(self::b64field($b, 'authRec', 40, 50), PASSWORD_DEFAULT);
        $wrapped = self::b64field($b, 'wrappedRec', 40, self::MAX_WRAPPED);
        if ($this->db->one('SELECT account_key FROM ' . $this->t('accounts') . ' WHERE account_key = ?', [$this->accKey($new)])) throw new ApiException('user_taken', 409);
        $accKey = $this->accKey($user); $newRaw = $this->rawKey($new);
        // Seit 2.144.0 (SICHERHEIT): zusätzlich ein vom SERVER erzeugtes Einmal-Token im Link. Den Code wählt der Browser, das Token nicht:
        // Nur wer die Mail an die neue Adresse erhält, kann die Änderung bestätigen.
        $nonce = self::b32(random_bytes(20));
        $this->accountOp($user, function (array &$acc) use ($auth, $recHash, $wrapped, $code, $accKey, $newRaw, $nonce) {
            if ($e = $this->verifyAuth($acc, 'pwHash', $auth)) return $e;
            if (!\in_array($acc['type'] ?? '', ['mail', 'comfort'], true)) return 'forbidden';
            if ((int) ($acc['lastMail'] ?? 0) > time() - self::MAIL_GAP) return 'mail_wait';
            $p = ['k' => $newRaw, 'h' => hash('sha256', $code), 'e' => time() + self::EMAIL_CHANGE_TTL, 'rh' => $recHash, 'wr' => $wrapped, 'n' => hash('sha256', $nonce)];
            if (($acc['type'] ?? '') === 'comfort') {
                if (!$this->comfortEnabled()) return 'comfort_unavailable';
                $p['es'] = $this->escrowSeal($accKey, $code); // Komfort-Konto: neuer Code wieder verschlüsselt hinterlegt (erst mit der Bestätigung wirksam)
            }
            $acc['pend'] = $p; $acc['lastMail'] = time();
            return ['ok' => true];
        });
        [$subj, $text] = $this->emailChangeMailText(self::lang($b), $new, $accKey, $code, $nonce);
        if (!MailHtml::send($this->mailer(), $new, $subj, $text, self::lang($b), 'account_email')) {
            $this->accountOp($user, function (array &$acc) { unset($acc['pend']); $acc['lastMail'] = 0; return ['ok' => true]; });
            throw new ApiException('mail_failed', 502);
        }
        return [200, ['ok' => true]];
    }

    /** Schritt 2 (Link aus der Mail, nicht angemeldet): Adresse wechseln. Body: key (Konto-Schlüssel), newUser, code. */
    private function accEmailConfirm(): array
    {
        $b = $this->post('acc', self::RATE_ACC);
        $key = Support::str($b, 'key');
        $new = strtolower(trim(Support::str($b, 'newUser')));
        if (preg_match('/\A[a-f0-9]{64}\z/D', $key) !== 1 || !self::validEmail($new)) throw new ApiException('forbidden', 403);
        $code = self::codeField($b);
        $nonce = strtoupper(Support::str($b, 'nonce'));
        $t = $this->t('accounts'); $meta = $this->t('meta');
        $newRaw = $this->rawKey($new);
        $res = $this->db->transaction(function () use ($key, $t, $meta, $code, $newRaw, $nonce) {
            $row = $this->db->one("SELECT data FROM $t WHERE account_key = ?" . $this->db->forUpdate(), [$key]);
            if (!$row) return 'forbidden';
            $acc = json_decode((string) $row['data'], true);
            $p = \is_array($acc) && \is_array($acc['pend'] ?? null) ? $acc['pend'] : null;
            if (!$p || (int) ($p['e'] ?? 0) < time() || !hash_equals((string) ($p['h'] ?? ''), hash('sha256', $code)) || !hash_equals((string) ($p['k'] ?? ''), $newRaw)) return 'forbidden';
            // Seit 2.144.0: Anforderungen mit Server-Token verlangen es. BACKWARD COMPATIBILITY: offene Anforderungen von vor dem Update (ohne «n») laufen wie bisher ab (24 Std.).
            if (isset($p['n']) && !hash_equals((string) $p['n'], hash('sha256', $nonce))) return 'forbidden';
            // Adresse inzwischen von einem anderen Konto belegt?
            $alias = 'al:' . substr($newRaw, 0, 61);
            $other = $this->db->one("SELECT account_key FROM $t WHERE account_key = ?", [$newRaw]);
            $al = $this->db->one("SELECT v FROM $meta WHERE k = ?", [$alias]);
            if (($other && $newRaw !== $key) || ($al && (string) $al['v'] !== $key)) return 'user_taken';
            $prev = \is_string($acc['cur'] ?? null) ? $acc['cur'] : null;
            $acc['recHash'] = (string) $p['rh']; $acc['wrappedRec'] = (string) $p['wr'];
            unset($acc['escrow'], $acc['pend']);
            if (isset($p['es'])) $acc['escrow'] = (string) $p['es'];
            $acc['verified'] = true; $acc['cur'] = $newRaw; $acc['lastMail'] = 0;
            if (isset($p['n'])) $acc['mailOk'] = time(); else unset($acc['mailOk']); // seit 2.144.0: nur mit Server-Token gilt die neue Adresse als vom Server bestätigt
            Passkey::dropAuthBlob($acc); // seit 2.133.0: Block «a» enthält die alte Adresse → nach der nächsten Passwort-Anmeldung neu erzeugt
            if ($newRaw !== $key && !$al) $this->db->exec("INSERT INTO $meta (k, v) VALUES (?, ?)", [$alias, $key]);
            if ($prev !== null && $prev !== $key && $prev !== $newRaw) $this->db->exec("DELETE FROM $meta WHERE k = ?", ['al:' . substr($prev, 0, 61)]); // frühere (nicht ursprüngliche) Adresse wieder frei
            $this->saveAcc($key, $acc);
            return ['ok' => true];
        });
        if (\is_string($res)) {
            if ($res === 'forbidden') { $this->s->rateLimit('acc_fail', self::RATE_ACC_FAIL); usleep(random_int(150000, 300000)); }
            throw new ApiException($res, $res === 'user_taken' ? 409 : 403);
        }
        return [200, $res];
    }

    /* ======================= 2FA (seit 2.54.0) ======================= */

    private function accMfaVerify(): array
    {
        $b = $this->post('acc', self::RATE_ACC);
        $kind = Support::str($b, 'kind') === 'rec' ? 'rec' : 'pw';
        $auth = self::b64field($b, $kind === 'rec' ? 'authRec' : 'auth', 40, 50);
        $pending = self::b64field($b, 'pending', 20, 64); $method = Support::str($b, 'method');
        return [200, $this->accountOp($this->userFromBody($b), function (array &$acc) use ($kind, $auth, $pending, $method, $b) {
            if ($e = $this->verifyAuth($acc, $kind === 'rec' ? 'recHash' : 'pwHash', $auth, false)) return $e;
            if (!Mfa::enabled($acc)) return 'mfa_expired';
            $m = $this->mfa($acc);
            $err = $m->complete($acc, $kind, $pending, $method, $b);
            if ($err === 'bad_code') return $this->mfaFail($acc);
            if ($err !== null) return $err;
            unset($acc['mfaFails'], $acc['mfaLocks']);
            $tok = $m->issueToken($acc);
            return $kind === 'rec'
                ? ['wrapped' => $acc['wrappedRec'], 'vault' => $acc['vault'], 'rev' => (int) $acc['rev'], 'type' => ($acc['type'] ?? 'zk'), 'mfaTok' => $tok]
                : ['wrapped' => $acc['wrappedPw'], 'vault' => $acc['vault'], 'rev' => (int) $acc['rev'], 'type' => ($acc['type'] ?? 'zk'), 'verified' => !empty($acc['verified']), 'mfaTok' => $tok] + self::pkInfo($acc);
        })];
    }

    /** Gemeinsamer Rahmen der Verwaltungsaktionen: Passwort-Nachweis (+ 2FA-Token, falls aktiv) und Konto unter Sperre. */
    private function mfaOp(callable $fn): array
    {
        $b = $this->post('acc', self::RATE_ACC);
        $auth = self::b64field($b, 'auth', 40, 50);
        return [200, $this->accountOp($this->userFromBody($b), function (array &$acc) use ($auth, $fn, $b) {
            if ($e = $this->verifyAuth($acc, 'pwHash', $auth)) return $e;
            $r = $fn($acc, $b);
            Mfa::finish($acc);
            return $r;
        })];
    }
    /** Nach dem Hinzufügen der ersten Methode: Wiederherstellungscodes + Token für die laufende Sitzung. */
    private function mfaFirst(array &$acc, bool $was, array $extra = []): array
    {
        $m = $this->mfa($acc);
        $out = $extra + $m->summary($acc);
        if (!$was) { $out['codes'] = $m->newBackup($acc); $out['mfaTok'] = $m->issueToken($acc); $out['backup'] = Mfa::BACKUP_COUNT; }
        return $out;
    }
    private function accMfaList(): array
    {
        return $this->mfaOp(function (array &$acc) {
            $r = $this->mfa($acc)->summary($acc);
            $r['orgRequired'] = false;
            if (!empty($acc['mfaReset']['at'])) $r['resetAt'] = (int) $acc['mfaReset']['at']; // seit 2.54.1
            try { if (($this->options['licenses'] ?? null) instanceof LicenseService) $r['orgRequired'] = $this->orgStore()->requiresMfa($this->accKey($this->userFromBody($this->body()))); } catch (\Throwable) {}
            return $r;
        });
    }
    private function accMfaTotpBegin(): array
    {
        return $this->mfaOp(function (array &$acc) {
            $u = $this->userFromBody($this->body());
            $r = $this->mfa($acc)->totpBegin($acc, 'terminsuche.ch:' . $u);
            return ['secret' => $r['secret'], 'qr' => $r['qr'], 'uri' => $r['uri']];
        });
    }
    private function accMfaTotpAdd(): array
    {
        return $this->mfaOp(function (array &$acc, array $b) {
            $was = Mfa::enabled($acc);
            $r = $this->mfa($acc)->totpAdd($acc, Support::str($b, 'code'), Support::str($b, 'name'));
            if (\is_string($r)) return $r === 'bad_code' ? $this->mfaFail($acc) : $r;
            return $this->mfaFirst($acc, $was);
        });
    }
    private function accMfaWaBegin(): array
    {
        return $this->mfaOp(function (array &$acc) {
            return ['options' => $this->mfa($acc)->waBegin($acc, $this->userFromBody($this->body()))];
        });
    }
    private function accMfaWaAdd(): array
    {
        return $this->mfaOp(function (array &$acc, array $b) {
            $was = Mfa::enabled($acc);
            $r = $this->mfa($acc)->waAdd($acc, Support::str($b, 'clientDataJSON'), Support::str($b, 'attestationObject'), Support::str($b, 'name'));
            if (\is_string($r)) return $r === 'bad_code' ? $this->mfaFail($acc) : $r;
            return $this->mfaFirst($acc, $was);
        });
    }
    private function accMfaRemove(): array
    {
        return $this->mfaOp(function (array &$acc, array $b) {
            $id = Support::str($b, 'id');
            $accKey = $this->accKey($this->userFromBody($b));
            $n = \count($acc['mfa']['f'] ?? []);
            // Pflicht-2FA der Organisation: die letzte Methode darf nicht entfernt werden.
            if ($n === 1) {
                try { if (($this->options['licenses'] ?? null) instanceof LicenseService && $this->orgStore()->requiresMfa($accKey)) return 'mfa_org_required'; } catch (ApiException $e) { throw $e; } catch (\Throwable) {}
            }
            if (!$this->mfa($acc)->remove($acc, $id)) return 'not_found';
            return Mfa::enabled($acc) ? $this->mfa($acc)->summary($acc) : ['factors' => [], 'backup' => 0];
        });
    }
    private function accMfaBackup(): array
    {
        return $this->mfaOp(function (array &$acc) {
            if (!Mfa::enabled($acc)) return 'mfa_expired';
            $m = $this->mfa($acc);
            return ['codes' => $m->newBackup($acc), 'backup' => Mfa::BACKUP_COUNT];
        });
    }

    /* ======================= Passkey-Anmeldung ohne Passwort (seit 2.133.0) =======================
     * Logik und Datenmodell: Passkey.php. Konten ohne Passkeys sehen keine neuen Felder (abwärtskompatibel).
     * Anmelden: acc_pk_options (Challenge) → acc_pk_login (Signatur). Verwalten (mit Passwort-Nachweis wie die 2FA): acc_pk_begin, acc_pk_add,
     * acc_pk_list, acc_pk_rename, acc_pk_remove, acc_pk_sync (Block «a» nach einer Passwort-Anmeldung erneuern). */

    private function accPkOptions(): array
    {
        $this->post('acc', self::RATE_ACC);
        return [200, Passkey::loginOptions($this->mfaSecret(), $this->rpId())];
    }

    private function pkDeny(): never
    {
        $this->s->rateLimit('acc_fail', self::RATE_ACC_FAIL);
        usleep(random_int(150000, 300000));
        throw new ApiException('forbidden', 403);
    }

    private function accPkLogin(): array
    {
        $b = $this->post('acc', self::RATE_ACC);
        $rp = $this->rpId();
        $nonce = Passkey::checkChallenge($this->mfaSecret(), $rp, Support::str($b, 'ch'));
        $cid = Support::str($b, 'id'); $uh = Support::str($b, 'userHandle');
        if ($nonce === null || preg_match('/\A[A-Za-z0-9_-]{16,1400}\z/D', $cid) !== 1 || ($uh !== '' && preg_match('/\A[A-Za-z0-9_-]{1,100}\z/D', $uh) !== 1)) $this->pkDeny();
        $meta = $this->t('meta'); $ix = self::pkIndex($rp, $cid);
        $row = $this->db->one("SELECT v FROM $meta WHERE k = ?", [$ix]);
        $key = $row ? (string) $row['v'] : '';
        if (preg_match('/\A[a-f0-9]{64}\z/D', $key) !== 1) $this->pkDeny();
        if (!$this->db->one('SELECT account_key FROM ' . $this->t('accounts') . ' WHERE account_key = ?', [$key])) {
            try { $this->db->exec("DELETE FROM $meta WHERE k = ?", [$ix]); } catch (\Throwable) {} // Konto inzwischen gelöscht: verwaiste Zuordnung
            $this->pkDeny();
        }
        return [200, $this->accountOpKey($key, function (array &$acc) use ($key, $nonce, $cid, $uh, $b) {
            $now = time();
            if ((int) ($acc['lockUntil'] ?? 0) > $now) { $this->headers['Retry-After'] = (string) ((int) $acc['lockUntil'] - $now); return 'locked'; }
            $pk = $this->pk($key);
            $e = $pk->login($acc, $nonce, $cid, Support::str($b, 'clientDataJSON'), Support::str($b, 'authenticatorData'), Support::str($b, 'signature'), $uh);
            if ($e === null) return $this->mfaFail($acc);
            if ($this->pkDenied($key)) return 'pk_org_denied'; // seit 2.134.0: Organisation verbietet die Anmeldung ohne Passwort (erst nach gültiger Signatur, verrät also nichts)
            if (Passkey::authBlob($acc) === '') return 'pk_stale'; // Passwort/Adresse geändert: einmal mit Passwort anmelden, dann erneuert der Browser den Block
            unset($acc['mfaFails'], $acc['mfaLocks']);
            $acc['lastSeen'] = $now;
            return ['w' => (string) $e['w'], 'a' => Passkey::authBlob($acc), 'vault' => $acc['vault'], 'rev' => (int) $acc['rev'],
                    'type' => ($acc['type'] ?? 'zk'), 'verified' => !empty($acc['verified']), 'mfaTok' => $pk->issueToken($acc), 'pk' => \count($acc['pkl']['k'])];
        })];
    }

    /** Rahmen der Verwaltung: Passwort-Nachweis (+ 2FA- oder Passkey-Sitzung, falls 2FA aktiv) und Konto unter Sperre. */
    private function pkOp(callable $fn): array
    {
        $b = $this->post('acc', self::RATE_ACC);
        $auth = self::b64field($b, 'auth', 40, 50);
        $user = $this->userFromBody($b);
        $key = $this->accKey($user);
        return [200, $this->accountOp($user, function (array &$acc) use ($auth, $fn, $b, $key) {
            if ($e = $this->verifyAuth($acc, 'pwHash', $auth)) return $e;
            $r = $fn($acc, $b, $this->pk($key));
            Mfa::finish($acc); Passkey::finish($acc);
            return $r;
        })];
    }
    private function accPkBegin(): array
    {
        return $this->pkOp(fn (array &$acc, array $b, Passkey $pk) => $this->pkNewDenied($b) ?? ['options' => $pk->begin($acc, $this->userFromBody($b))]);
    }
    /**
     * Body: clientDataJSON, attestationObject, mode («prf» | «2fa»). Mit «prf»: w (verpackter Tresor-Schlüssel), a (Block «a»), n (verschlüsselter Name, optional).
     * Mit «2fa» (Gerät ohne PRF): name; der Passkey wird als zweiter Faktor gespeichert (wie acc_mfa_wa_add, inkl. Wiederherstellungscodes beim ersten Faktor).
     */
    private function accPkAdd(): array
    {
        return $this->pkOp(function (array &$acc, array $b, Passkey $pk) {
            if (Support::str($b, 'mode') !== '2fa' && ($d = $this->pkNewDenied($b)) !== null) return $d; // seit 2.134.0 (Passkey als zweiter Faktor bleibt erlaubt)
            $c = $pk->verifyCreate($acc, Support::str($b, 'clientDataJSON'), Support::str($b, 'attestationObject'));
            if (\is_string($c)) return $c === 'bad_code' ? $this->mfaFail($acc) : $c;
            if (Support::str($b, 'mode') === '2fa') {
                $was = Mfa::enabled($acc);
                $r = $this->mfa($acc)->addWa($acc, $c['cid'], $c['pk'], $c['cnt'], Support::str($b, 'name'));
                if (\is_string($r)) return $r;
                return ['mode' => '2fa'] + $this->mfaFirst($acc, $was);
            }
            $meta = $this->t('meta'); $ix = self::pkIndex($this->rpId(), $c['cid']);
            if ($this->db->one("SELECT v FROM $meta WHERE k = ?", [$ix])) return 'mfa_exists';
            $r = $pk->add($acc, $c, Support::str($b, 'w'), Support::str($b, 'n'), Support::str($b, 'a'));
            if (\is_string($r)) return $r;
            $this->db->exec("INSERT INTO $meta (k, v) VALUES (?, ?)", [$ix, $this->accKey($this->userFromBody($b))]);
            return ['mode' => 'prf'] + $pk->summary($acc);
        });
    }
    private function accPkList(): array
    {
        return $this->pkOp(fn (array &$acc, array $b, Passkey $pk) => $pk->summary($acc) + ($this->pkNewDenied($b) !== null ? ['orgDenied' => true] : [])); // seit 2.134.0: «orgDenied» nur bei Verbot
    }
    private function accPkRename(): array
    {
        return $this->pkOp(function (array &$acc, array $b, Passkey $pk) {
            return $pk->rename($acc, Support::str($b, 'id'), Support::str($b, 'n')) ? $pk->summary($acc) : 'not_found';
        });
    }
    private function accPkRemove(): array
    {
        return $this->pkOp(function (array &$acc, array $b, Passkey $pk) {
            $gone = $pk->remove($acc, Support::str($b, 'id'));
            if ($gone === null) return 'not_found';
            $this->pkIndexDrop([$gone]);
            return $pk->summary($acc);
        });
    }
    private function accPkSync(): array
    {
        return $this->pkOp(function (array &$acc, array $b) {
            $a = Support::str($b, 'a');
            if (!Passkey::has($acc)) return 'not_found';
            if (!Passkey::blobOk($a)) return 'bad_pk';
            Passkey::setAuthBlob($acc, $a);
            return ['ok' => true];
        });
    }
}
