<?php
/**
 * terminsuche – Organisation (Plan «Organisation», seit 2.46.0).
 *
 * Eine Organisation hat ein Admin-Konto, Teams und Mitglieder (Konten). Jedes Team hat einen eigenen, im BROWSER
 * verschlüsselten Tresor (Ordner und Umfrage-Links). Der Teamschlüssel steht nie im Klartext auf dem Server:
 * er wird pro Mitglied mit dessen öffentlichem ECDH-Schlüssel verpackt («wrapped»). Der Server speichert nur
 * zufällige IDs, den Konto-Schlüssel (HMAC, kein Klartext-Name), die Zuordnung Mitglied ↔ Team (nötig für die
 * Zugriffskontrolle), Hash des Einladungscodes und verschlüsselte Blöcke. Namen von Teams, Ordnern und
 * Mitgliedern sowie alle Umfrage-Links sind verschlüsselt (Organisations-Tresor bzw. Team-Tresor).
 *
 * Zugriff: jede Aktion wird mit dem Konto-Nachweis (wie acc_save) bestätigt; Verwaltung nur durch das Admin-Konto,
 * Team-Tresor lesen/schreiben nur durch Mitglieder des Teams. Lesen bleibt nach Ablauf der Lizenz möglich,
 * Schreiben nicht.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

final class OrgStore
{
    public const MAX_VAULT    = 260000;
    public const MAX_TEAMS    = 50;
    public const MAX_MEMBERS  = 500;
    public const INVITE_DAYS  = 14;
    public const MAX_OPEN_INVITES = 50; // seit 2.63.0: offene Einladungen je Team (Missbrauchsbremse für Team-Admins)
    public const WRAPPED_MAX  = 400;
    public const PLAN         = 'org';
    public const MAX_ORGS_PER_ACCOUNT = 10; // seit 2.68.0: höchstens so viele Organisationen je Konto (Missbrauchsbremse)

    public function __construct(private Db $db, private LicenseService $licenses) {}

    /**
     * Seit 2.68.0 (BACKWARD COMPATIBILITY): Ein Konto kann in mehreren Organisationen Mitglied sein. Der Client nennt mit «orgSel» die Organisation,
     * auf die sich die Aktion bezieht. Ohne Angabe (ältere Clients, erster Aufruf) gilt die älteste Mitgliedschaft – bei Konten mit nur einer
     * Organisation ist das exakt das bisherige Verhalten. Nennt der Client eine Organisation, in der das Konto kein aktives Mitglied ist, gilt «keine Organisation».
     */
    private string $sel = '';
    public function select(string $orgId): void { $this->sel = Support::validId($orgId) ? $orgId : ''; }

    private function o(): string { return $this->db->t('orgs'); }
    private function m(): string { return $this->db->t('org_members'); }
    private function tm(): string { return $this->db->t('org_teams'); }
    private function tmm(): string { return $this->db->t('org_team_members'); }

    private static function validPub(string $p): bool { return preg_match('/\A[A-Za-z0-9_-]{80,120}\z/D', $p) === 1; }
    private static function validWrapped(string $w): bool { return preg_match('/\A[A-Za-z0-9_-]{60,' . self::WRAPPED_MAX . '}\z/D', $w) === 1; }
    private static function validCode(string $c): bool { return preg_match('/\A[A-Za-z0-9_-]{20,64}\z/D', $c) === 1; }
    private static function validMemberId(string $id): bool { return preg_match('/\A[A-Za-z0-9_-]{12}\z/D', $id) === 1; }

    private function newId(string $table, int $bytes): string
    {
        do { $id = Support::randomId($bytes); } while ($this->db->one("SELECT id FROM $table WHERE id = ?", [$id]));
        return $id;
    }

    /** Lizenz muss zum Plan «org» gehören; bei $write zusätzlich aktiv (oder in Kulanzfrist). */
    private function licState(int $seq): array
    {
        $l = $this->db->one('SELECT * FROM ' . $this->db->t('licenses') . ' WHERE seq = ?', [$seq]);
        if (!$l) return ['state' => 'expired', 'seats' => 0, 'validUntil' => 0, 'plan' => ''];
        $l['valid_until'] = (int) $l['valid_until'];
        return ['state' => $this->licenses->state($l), 'seats' => (int) $l['seats'], 'validUntil' => $l['valid_until'], 'plan' => (string) $l['plan']];
    }
    private function requireWritable(array $org): void
    {
        $ls = $this->licState((int) $org['license_seq']);
        if (!\in_array($ls['state'], ['active', 'grace'], true)) throw new ApiException('license_inactive', 402);
    }

    /** Seit 2.67.9: Ist dieses Konto aktives Mitglied einer Organisation mit aktiver Lizenz (aktiv oder Kulanzfrist)? */
    public function licenseActive(string $accKey): bool
    {
        $me = $this->memberByAccount($accKey);
        if (!$me) return false;
        $org = $this->db->one('SELECT license_seq FROM ' . $this->o() . ' WHERE id = ?', [$me['org_id']]);
        return $org && \in_array($this->licState((int) $org['license_seq'])['state'], ['active', 'grace'], true);
    }

    private function memberByAccount(string $accKey): ?array
    {
        $rows = $this->memberships($accKey);
        if (!$rows) return null;
        if ($this->sel === '') return $rows[0];
        foreach ($rows as $r) if ((string) $r['org_id'] === $this->sel) return $r;
        return null;
    }
    /** Seit 2.68.0: alle aktiven Mitgliedschaften des Kontos, älteste zuerst. */
    private function memberships(string $accKey): array
    {
        return $this->db->all('SELECT * FROM ' . $this->m() . " WHERE account_key = ? AND status = 'active' ORDER BY created_at, id", [$accKey]);
    }
    /**
     * Seit 2.63.0 (BACKWARD COMPATIBILITY): Spalten «org_team_members.role» und «org_members.invited_team» kommen mit dem Update 2.63.0.
     * Fehlen sie (Update noch nicht ausgeführt), verhält sich alles wie bis 2.62.0: nur der Org-Admin verwaltet, es gibt keine Team-Admins.
     */
    private array $colCache = [];
    private function hasCol(string $table, string $col): bool
    {
        $k = $table . '.' . $col;
        if (!isset($this->colCache[$k])) {
            try { $this->db->one("SELECT $col FROM $table LIMIT 1"); $this->colCache[$k] = true; }
            catch (\Throwable) { $this->colCache[$k] = false; }
        }
        return $this->colCache[$k];
    }
    private function hasRoleCol(): bool { return $this->hasCol($this->tmm(), 'role'); }
    private function hasInvCol(): bool { return $this->hasCol($this->m(), 'invited_team'); }
    /** Seit 2.83.0 (BACKWARD COMPATIBILITY): Spalte «org_members.invite_pre» kommt mit dem Update 2.83.0. Fehlt sie, wird die Vorbereitung ignoriert (Zuordnung wie bisher durch einen Admin-Browser). */
    private function hasPreCol(): bool { return $this->hasCol($this->m(), 'invite_pre'); }
    public const MAX_PRE = 10;
    /**
     * Seit 2.83.0: Vorbereitete Teamzuordnung einer Einladung prüfen und als JSON ablegen. Der Server sieht nur verschlüsselte Pakete (Teamschlüssel,
     * im Browser mit einem Schlüsselteil gesperrt, der nie zum Server gelangt) und kann sie nicht lesen.
     * Org-Admin: beliebige Teams der Organisation (mit/ohne Team-Admin-Rolle); Team-Admin: nur sein Team, nie mit Admin-Rolle.
     */
    private function cleanPre(array $pre, array $me, array $org, string $teamId): string
    {
        if (!$pre || !$this->hasPreCol()) return '';
        $admin = $me['role'] === 'admin'; $out = []; $seen = [];
        foreach (\array_slice($pre, 0, self::MAX_PRE) as $x) {
            if (!\is_array($x)) continue;
            $t = (string) ($x['t'] ?? ''); $w = (string) ($x['w'] ?? ''); $a = ($x['a'] ?? false) === true || ($x['a'] ?? 0) === 1;
            if (!Support::validId($t) || !self::validWrapped($w) || isset($seen[$t])) throw new ApiException('bad_pre', 400);
            if (!$admin && ($t !== $teamId || $a)) throw new ApiException('forbidden', 403);
            $this->teamRow($t, (string) $org['id']); // gehört das Team zur Organisation?
            $seen[$t] = 1; $out[] = ['t' => $t, 'a' => $a ? 1 : 0, 'w' => $w];
        }
        $j = json_encode($out, JSON_UNESCAPED_SLASHES);
        return \strlen((string) $j) <= 3900 ? (string) $j : '';
    }
    /** @return array<int,array{t:string,a:int,w:string}> */
    private static function readPre(string $json): array
    {
        $a = json_decode($json, true);
        if (!\is_array($a)) return [];
        $out = [];
        foreach ($a as $x) if (\is_array($x) && Support::validId((string) ($x['t'] ?? '')) && self::validWrapped((string) ($x['w'] ?? ''))) $out[] = ['t' => (string) $x['t'], 'a' => (int) ($x['a'] ?? 0) === 1 ? 1 : 0, 'w' => (string) $x['w']];
        return $out;
    }
    /** Ist dieses Mitglied Team-Admin des Teams? (Der Org-Admin zählt hier nicht mit; er hat ohnehin alle Rechte.) */
    private function isTeamAdmin(string $memberId, string $teamId): bool
    {
        if (!$this->hasRoleCol()) return false;
        $r = $this->db->one('SELECT role FROM ' . $this->tmm() . ' WHERE team_id = ? AND member_id = ?', [$teamId, $memberId]);
        return $r && (string) $r['role'] === 'admin';
    }
    /** @return string[] IDs der Teams, in denen dieses Mitglied Team-Admin ist */
    private function adminTeamIds(string $memberId): array
    {
        if (!$this->hasRoleCol()) return [];
        return array_map(static fn ($r) => (string) $r['team_id'], $this->db->all('SELECT team_id FROM ' . $this->tmm() . " WHERE member_id = ? AND role = 'admin'", [$memberId]));
    }

    private function orgRow(string $id, bool $lock = false): array
    {
        $r = $this->db->one('SELECT * FROM ' . $this->o() . ' WHERE id = ?' . ($lock ? $this->db->forUpdate() : ''), [$id]);
        if (!$r) throw new ApiException('not_found', 404);
        return $r;
    }
    /** @return array{0:array,1:array} Mitglieds-Zeile und Organisation des Kontos (Fehler, wenn keine) */
    private function ctx(string $accKey, bool $adminOnly, bool $lock = false): array
    {
        $me = $this->memberByAccount($accKey);
        if (!$me) throw new ApiException('no_org', 404);
        if ($adminOnly && $me['role'] !== 'admin') throw new ApiException('forbidden', 403);
        return [$me, $this->orgRow((string) $me['org_id'], $lock)];
    }
    private function teamRow(string $teamId, string $orgId, bool $lock = false): array
    {
        if (!Support::validId($teamId)) throw new ApiException('not_found', 404);
        $r = $this->db->one('SELECT * FROM ' . $this->tm() . ' WHERE id = ? AND org_id = ?' . ($lock ? $this->db->forUpdate() : ''), [$teamId, $orgId]);
        if (!$r) throw new ApiException('not_found', 404);
        return $r;
    }

    /* ----------------------------------------------------------------- Lesen */

    /* ------------------------------------------------------------- 2FA-Pflicht (seit 2.54.0) */

    /**
     * Verlangt eine der Organisationen dieses Kontos 2FA? Fehlt die Spalte (Update nicht ausgeführt), gilt «nein».
     * Seit 2.68.0: kontoweit – verlangt EINE Organisation 2FA, gilt die Pflicht für das ganze Konto (und damit für alle seine Organisationen).
     */
    public function requiresMfa(string $accKey): bool
    {
        try {
            foreach ($this->memberships($accKey) as $me) {
                $r = $this->db->one('SELECT mfa_required FROM ' . $this->o() . ' WHERE id = ?', [$me['org_id']]);
                if ($r && (int) $r['mfa_required'] === 1) return true;
            }
            return false;
        } catch (\Throwable) { return false; }
    }
    /** Nur Admin; der Admin braucht selbst eine aktive 2FA, bevor er sie für die Organisation vorschreibt. */
    public function setMfaRequired(string $accKey, bool $on, bool $adminHasMfa): void
    {
        [, $org] = $this->ctx($accKey, true);
        if ($on && !$adminHasMfa) throw new ApiException('mfa_setup_first', 409);
        try { $this->db->exec('UPDATE ' . $this->o() . ' SET mfa_required = ? WHERE id = ?', [$on ? 1 : 0, $org['id']]); }
        catch (\Throwable) { throw new ApiException('update_required', 503); }
    }

    /* ------------------------------------------------------------- Passkey-Anmeldung ohne Passwort (seit 2.134.0) */

    /** BACKWARD COMPATIBILITY: Spalte «orgs.pk_denied» kommt mit dem Update 2.134.0. Fehlt sie, gilt überall «erlaubt» (Verhalten wie bis 2.133.x). */
    private function hasPkCol(): bool { return $this->hasCol($this->o(), 'pk_denied'); }
    /**
     * Verbietet EINE Organisation dieses Kontos die Anmeldung ohne Passwort mit Passkey? Wie bei der 2FA-Pflicht (2.68.0) gilt die strengste Vorgabe
     * kontoweit. Betrifft nur die passwortlose Anmeldung und das Einrichten neuer solcher Passkeys; Passkeys als zweiter Faktor (2FA) bleiben erlaubt.
     */
    public function deniesPasskey(string $accKey): bool
    {
        if (!$this->hasPkCol()) return false;
        foreach ($this->memberships($accKey) as $me) {
            $r = $this->db->one('SELECT pk_denied FROM ' . $this->o() . ' WHERE id = ?', [$me['org_id']]);
            if ($r && (int) $r['pk_denied'] === 1) return true;
        }
        return false;
    }
    /** Nur Admin. Vorhandene Passkeys werden nicht gelöscht; sie ruhen, solange die Organisation sie verbietet. */
    public function setPkDenied(string $accKey, bool $deny): void
    {
        if (!$this->hasPkCol()) throw new ApiException('update_required', 503);
        [, $org] = $this->ctx($accKey, true);
        $this->db->exec('UPDATE ' . $this->o() . ' SET pk_denied = ? WHERE id = ?', [$deny ? 1 : 0, $org['id']]);
    }

    /**
     * Seit 2.54.1: Konto-Schlüssel eines Mitglieds, dessen 2FA der Admin zurücksetzen darf. Nur Admin, nur bei aktiver Pflicht-2FA,
     * nur normale Mitglieder derselben Organisation (nicht sich selbst, nicht andere Admins).
     */
    public function mfaResetTarget(string $accKey, string $memberId): string
    {
        if (!self::validMemberId($memberId)) throw new ApiException('not_found', 404);
        [$me, $org] = $this->ctx($accKey, true);
        if ((int) ($org['mfa_required'] ?? 0) !== 1) throw new ApiException('mfa_not_required', 409);
        if ($memberId === $me['id']) throw new ApiException('forbidden', 403);
        $r = $this->db->one('SELECT account_key, role, status FROM ' . $this->m() . ' WHERE id = ? AND org_id = ?', [$memberId, $org['id']]);
        if (!$r || $r['status'] !== 'active' || $r['role'] === 'admin' || (string) $r['account_key'] === '') throw new ApiException('not_found', 404);
        return (string) $r['account_key'];
    }

    /** Alles, was dieses Konto sehen darf. $mfaMissing: Organisation verlangt 2FA, das Konto hat keine → nur Status, keine Tresore. */
    public function state(string $accKey, bool $mfaMissing = false): array
    {
        $me = $this->memberByAccount($accKey);
        $list = $this->orgList($accKey);
        $reqs = $this->myRequests($accKey); // seit 2.105.0 (additiv): eigene offene Beitrittsanfragen
        if (!$me) return ['org' => null, 'orgs' => $list, 'requests' => $reqs];
        $org = $this->orgRow((string) $me['org_id']);
        $admin = $me['role'] === 'admin';
        $ls = $this->licState((int) $org['license_seq']);
        $out = ['orgs' => $list, 'requests' => $reqs, 'org' => [
            'id' => $org['id'], 'role' => $me['role'], 'member' => $me['id'],
            'license' => ['state' => $ls['state'], 'seats' => $ls['seats'], 'validUntil' => $ls['validUntil']],
            'mfaRequired' => (int) ($org['mfa_required'] ?? 0) === 1,
            'pkDenied' => $this->hasPkCol() && (int) ($org['pk_denied'] ?? 0) === 1, // seit 2.134.0 (additiv)
            'teamRoles' => $this->hasRoleCol() && $this->hasInvCol(), // seit 2.63.0: Team-Admins verfügbar (Update 2.63.0 ausgeführt)
        ]];
        if ($mfaMissing) { $out['org']['mfaMissing'] = true; $out['teams'] = []; return $out; }
        if ($admin) { $out['org']['vault'] = (string) $org['vault']; $out['org']['rev'] = (int) $org['rev']; }
        // Seit 2.105.0 (additiv): Beitritt per Code – nur für den Org-Admin: eingeschaltet? hinterlegte Info-Mail-Adresse (seine eigene Angabe)
        if ($admin && $this->hasJoin()) $out['org']['join'] = ['on' => (string) ($org['join_hash'] ?? '') !== '', 'mail' => (string) preg_replace('/\A[a-z]{2}\|/', '', (string) ($org['join_mail'] ?? ''))]
            // Seit 2.149.0 (additiv): Häufigkeit der Info-Mail ('' = nie festgelegt, off, now, day) und Stunde der täglichen Zusammenfassung. Fehlt das Update, fehlen die Felder.
            + ($this->hasJoinFreq() ? ['freq' => self::cleanFreq((string) ($org['join_freq'] ?? '')), 'hour' => max(0, min(23, (int) ($org['join_hour'] ?? 7)))] : []);
        $tmm = $this->tmm(); $tm = $this->tm();
        $roleCol = $this->hasRoleCol();
        $rows = $this->db->all('SELECT t.id, t.vault, t.rev, x.wrapped' . ($roleCol ? ', x.role AS trole' : '') . " FROM $tm t JOIN $tmm x ON x.team_id = t.id WHERE x.member_id = ? AND t.org_id = ? ORDER BY t.created_at", [$me['id'], $org['id']]);
        // Seit 2.63.0 (additiv): «role» = admin|member je Team (Team-Admin); ältere Clients ignorieren das Feld.
        $out['teams'] = array_map(static fn ($r) => ['id' => $r['id'], 'vault' => (string) $r['vault'], 'rev' => (int) $r['rev'], 'wrapped' => (string) $r['wrapped'], 'role' => (($r['trole'] ?? 'member') === 'admin') ? 'admin' : 'member'], $rows);
        if ($admin) {
            $jn = $this->hasJoin();
            $mem = $this->db->all('SELECT id, role, status, pub, invite_exp, created_at' . ($this->hasInvCol() ? ', invited_team' : '') . ($jn ? ', join_note' : '') . ' FROM ' . $this->m() . ' WHERE org_id = ? ORDER BY created_at', [$org['id']]);
            // Seit 2.105.0: abgelaufene Beitrittsanfragen nicht mehr anzeigen (das Aufräumen entfernt sie)
            $now = time(); $mem = array_values(array_filter($mem, static fn ($r) => $r['status'] !== 'requested' || (int) $r['invite_exp'] >= $now));
            $links = $this->db->all('SELECT x.team_id, x.member_id' . ($roleCol ? ', x.role' : '') . " FROM $tmm x JOIN $tm t ON t.id = x.team_id WHERE t.org_id = ?", [$org['id']]);
            $by = []; $tadm = [];
            foreach ($links as $l) { $by[$l['member_id']][] = $l['team_id']; if (($l['role'] ?? '') === 'admin') $tadm[$l['member_id']][] = $l['team_id']; }
            // Seit 2.54.0: Hat das Mitglied 2FA? (nur ja/nein, die Konto-Zuordnung kennt der Server ohnehin)
            $mf = [];
            try {
                foreach ($this->db->all('SELECT m.id AS mid, (a.data LIKE ?) AS f FROM ' . $this->m() . ' m JOIN ' . $this->db->t('accounts') . ' a ON a.account_key = m.account_key WHERE m.org_id = ?', ['%"mfa":{"f":[{%', $org['id']]) as $x) $mf[$x['mid']] = (int) $x['f'] === 1;
            } catch (\Throwable) { /* Tabelle fehlt: ignorieren */ }
            $out['members'] = array_map(static fn ($r) => [
                'id' => $r['id'], 'role' => $r['role'], 'status' => $r['status'], 'pub' => (string) $r['pub'],
                'inviteExp' => (int) $r['invite_exp'], 'created' => (int) $r['created_at'], 'teams' => $by[$r['id']] ?? [],
                'mfa' => $mf[$r['id']] ?? false, 'teamAdmin' => $tadm[$r['id']] ?? [],
                'invitedTeam' => (string) ($r['invited_team'] ?? ''), // seit 2.83.0 (additiv)
            ] + ($r['status'] === 'requested' ? ['note' => explode('.', (string) ($r['join_note'] ?? ''), 2)[0]] : []), $mem); // seit 2.105.0 (additiv): verschlüsselte Angaben der Anfrage
            $out['teamIds'] = array_map(static fn ($r) => $r['id'], $this->db->all('SELECT id FROM ' . $tm . ' WHERE org_id = ? ORDER BY created_at', [$org['id']]));
        } elseif ($adminTeams = $this->adminTeamIds((string) $me['id'])) {
            // Seit 2.63.0: Team-Admins sehen NUR die Mitglieder ihrer Teams (Kennung, öffentlicher Schlüssel, Status) und die von ihnen
            // eingeladenen Personen – keine Namen (die liegen verschlüsselt), keine 2FA-Angaben, keine übrigen Mitglieder der Organisation.
            $inv = $this->hasInvCol();
            $mem = $this->db->all('SELECT id, role, status, pub, invite_exp, created_at' . ($inv ? ', invited_team' : '') . ' FROM ' . $this->m() . ' WHERE org_id = ? ORDER BY created_at', [$org['id']]);
            $links = $this->db->all("SELECT x.team_id, x.member_id" . ($roleCol ? ', x.role' : '') . " FROM $tmm x JOIN $tm t ON t.id = x.team_id WHERE t.org_id = ?", [$org['id']]);
            $by = []; $tadm = [];
            foreach ($links as $l) { if (!\in_array($l['team_id'], $adminTeams, true)) continue; $by[$l['member_id']][] = $l['team_id']; if (($l['role'] ?? '') === 'admin') $tadm[$l['member_id']][] = $l['team_id']; }
            $vis = [];
            foreach ($mem as $r) {
                $itm = $inv ? (string) ($r['invited_team'] ?? '') : '';
                if (!isset($by[$r['id']]) && !\in_array($itm, $adminTeams, true)) continue;
                $vis[] = ['id' => $r['id'], 'role' => $r['role'], 'status' => $r['status'], 'pub' => (string) $r['pub'], 'inviteExp' => (int) $r['invite_exp'], 'created' => (int) $r['created_at'],
                    'teams' => $by[$r['id']] ?? [], 'teamAdmin' => $tadm[$r['id']] ?? [], 'invitedTeam' => \in_array($itm, $adminTeams, true) ? $itm : ''];
            }
            $out['members'] = $vis; $out['adminTeams'] = $adminTeams;
        }
        return $out;
    }

    /**
     * Seit 2.68.0 (additiv): Liste aller Organisationen des Kontos für den Umschalter: Kennung, Rolle, Mitglieds-ID, Lizenzstatus.
     * Namen kennt der Server nicht (verschlüsselt); der Client ermittelt sie selbst.
     */
    private function orgList(string $accKey): array
    {
        $out = [];
        foreach ($this->memberships($accKey) as $r) {
            $o = $this->db->one('SELECT id, license_seq FROM ' . $this->o() . ' WHERE id = ?', [$r['org_id']]);
            if (!$o) continue;
            $ls = $this->licState((int) $o['license_seq']);
            $out[] = ['id' => (string) $o['id'], 'role' => $r['role'] === 'admin' ? 'admin' : 'member', 'member' => (string) $r['id'],
                'license' => ['state' => $ls['state'], 'validUntil' => $ls['validUntil']]];
        }
        return $out;
    }

    /* ------------------------------------------------------------- Einrichten */

    /**
     * Organisation anlegen: Das Konto wird Admin. Pro Lizenz und Konto höchstens eine Organisation.
     * Seit 2.128.0 (SICHERHEIT): zusätzlich der Verwaltungscode der Lizenz. Vorher wurde Admin, wer zuerst mit dem Schlüssel kam.
     */
    public function create(string $accKey, string $licenseKey, string $vault, string $pub, string $adminCode = ''): array
    {
        $vault = Support::blob($vault, self::MAX_VAULT);
        if (!self::validPub($pub)) throw new ApiException('bad_pub');
        $lic = $this->licenses->byKey($licenseKey);
        if (!$lic) throw new ApiException('unknown_key', 404);
        if ($lic['plan'] !== self::PLAN) throw new ApiException('plan_required', 403);
        if (!\in_array($this->licenses->state($lic), ['active', 'grace'], true)) throw new ApiException('license_inactive', 402);
        LicenseService::requireAdmin($lic, $adminCode);
        return $this->db->transaction(function () use ($accKey, $lic, $vault, $pub) {
            // Seit 2.68.0: Mitglied anderer Organisationen darf zusätzlich eine eigene gründen; Admin höchstens einer Organisation (der Organisations-Schlüssel liegt einzeln im Konto-Tresor).
            if ($this->db->one('SELECT id FROM ' . $this->m() . " WHERE account_key = ? AND role = 'admin'", [$accKey])) throw new ApiException('already_member', 409);
            if (\count($this->memberships($accKey)) >= self::MAX_ORGS_PER_ACCOUNT) throw new ApiException('too_many_orgs', 409);
            if ($this->db->one('SELECT id FROM ' . $this->o() . ' WHERE license_seq = ?' . $this->db->forUpdate(), [$lic['seq']])) throw new ApiException('exists', 409);
            $id = $this->newId($this->o(), 12); $mid = $this->newId($this->m(), 9); $now = time();
            $this->db->exec('INSERT INTO ' . $this->o() . ' (id, license_seq, admin_key, vault, rev, created_at, updated_at) VALUES (?, ?, ?, ?, 1, ?, ?)', [$id, $lic['seq'], $accKey, $vault, $now, $now]);
            $this->db->exec('INSERT INTO ' . $this->m() . " (id, org_id, account_key, role, status, pub, created_at) VALUES (?, ?, ?, 'admin', 'active', ?, ?)", [$mid, $id, $accKey, $pub, $now]);
            return ['id' => $id, 'member' => $mid];
        });
    }

    /** Organisations-Tresor (Teamnamen, Mitgliedernamen) speichern. */
    public function saveOrg(string $accKey, int $rev, string $vault): array
    {
        $vault = Support::blob($vault, self::MAX_VAULT);
        return $this->db->transaction(function () use ($accKey, $rev, $vault) {
            [, $org] = $this->ctx($accKey, true, true);
            $this->requireWritable($org);
            if ((int) $org['rev'] !== $rev) throw new ApiException('conflict', 409, [], ['rev' => (int) $org['rev'], 'vault' => (string) $org['vault']]);
            $n = $rev + 1;
            $this->db->exec('UPDATE ' . $this->o() . ' SET vault = ?, rev = ?, updated_at = ? WHERE id = ?', [$vault, $n, time(), $org['id']]);
            return ['rev' => $n];
        });
    }

    /** Organisation samt Teams entfernen (Admin). Die Konten selbst bleiben bestehen. */
    public function deleteOrg(string $accKey): void
    {
        $this->db->transaction(function () use ($accKey) {
            [, $org] = $this->ctx($accKey, true, true);
            $this->purge((string) $org['id']);
        });
    }
    private function purge(string $orgId): void
    {
        $this->db->exec('DELETE FROM ' . $this->tmm() . ' WHERE team_id IN (SELECT id FROM ' . $this->tm() . ' WHERE org_id = ?)', [$orgId]);
        $this->db->exec('DELETE FROM ' . $this->tm() . ' WHERE org_id = ?', [$orgId]);
        $this->db->exec('DELETE FROM ' . $this->m() . ' WHERE org_id = ?', [$orgId]);
        $this->db->exec('DELETE FROM ' . $this->o() . ' WHERE id = ?', [$orgId]);
    }

    /* ------------------------------------------------------------------ Teams */

    /** Neues Team (Admin); der Admin ist immer Mitglied jedes Teams. */
    public function teamCreate(string $accKey, string $vault, string $wrapped): array
    {
        $vault = Support::blob($vault, self::MAX_VAULT);
        if (!self::validWrapped($wrapped)) throw new ApiException('bad_wrapped');
        return $this->db->transaction(function () use ($accKey, $vault, $wrapped) {
            [$me, $org] = $this->ctx($accKey, true, true);
            $this->requireWritable($org);
            if ((int) $this->db->one('SELECT COUNT(*) AS n FROM ' . $this->tm() . ' WHERE org_id = ?', [$org['id']])['n'] >= self::MAX_TEAMS) throw new ApiException('too_many_teams', 409);
            $id = $this->newId($this->tm(), 12); $now = time();
            $this->db->exec('INSERT INTO ' . $this->tm() . ' (id, org_id, vault, rev, created_at, updated_at) VALUES (?, ?, ?, 1, ?, ?)', [$id, $org['id'], $vault, $now, $now]);
            $this->db->exec('INSERT INTO ' . $this->tmm() . ' (team_id, member_id, wrapped) VALUES (?, ?, ?)', [$id, $me['id'], $wrapped]);
            return ['id' => $id, 'rev' => 1];
        });
    }

    /** Team-Tresor speichern (jedes Mitglied des Teams). */
    public function teamSave(string $accKey, string $teamId, int $rev, string $vault): array
    {
        $vault = Support::blob($vault, self::MAX_VAULT);
        return $this->db->transaction(function () use ($accKey, $teamId, $rev, $vault) {
            [$me, $org] = $this->ctx($accKey, false);
            $team = $this->teamRow($teamId, (string) $org['id'], true);
            if (!$this->db->one('SELECT member_id FROM ' . $this->tmm() . ' WHERE team_id = ? AND member_id = ?', [$team['id'], $me['id']])) throw new ApiException('forbidden', 403);
            $this->requireWritable($org);
            if ((int) $team['rev'] !== $rev) throw new ApiException('conflict', 409, [], ['rev' => (int) $team['rev'], 'vault' => (string) $team['vault']]);
            $n = $rev + 1;
            $this->db->exec('UPDATE ' . $this->tm() . ' SET vault = ?, rev = ?, updated_at = ? WHERE id = ?', [$vault, $n, time(), $team['id']]);
            return ['rev' => $n];
        });
    }

    public function teamDelete(string $accKey, string $teamId): void
    {
        $this->db->transaction(function () use ($accKey, $teamId) {
            [, $org] = $this->ctx($accKey, true, true);
            $team = $this->teamRow($teamId, (string) $org['id'], true);
            $this->db->exec('DELETE FROM ' . $this->tmm() . ' WHERE team_id = ?', [$team['id']]);
            $this->db->exec('DELETE FROM ' . $this->tm() . ' WHERE id = ?', [$team['id']]);
        });
    }

    /**
     * Mitglieder eines Teams ändern (Admin).
     * $add: [{m, wrapped}] (Teamschlüssel für das Mitglied verpackt), $remove: [Mitglieds-IDs].
     * $rotate (beim Entfernen): {vault, rev, rewrap:[{m, wrapped}]} – neuer Teamschlüssel: Tresor neu verschlüsselt und für ALLE
     * verbleibenden Mitglieder neu verpackt; so kann ein entferntes Mitglied den Tresor nicht mehr lesen (bereits bekannte Umfrage-Links bleiben bekannt).
     */
    public function teamSet(string $accKey, string $teamId, array $add, array $remove, ?array $rotate): array
    {
        return $this->db->transaction(function () use ($accKey, $teamId, $add, $remove, $rotate) {
            [$me, $org] = $this->ctx($accKey, false, true);
            $orgAdmin = $me['role'] === 'admin';
            // Seit 2.63.0: Auch der Team-Admin dieses Teams darf Mitglieder zuordnen/entfernen (nur in seinem Team, nur reguläre Mitglieder).
            if (!$orgAdmin && !$this->isTeamAdmin((string) $me['id'], $teamId)) throw new ApiException('forbidden', 403);
            $this->requireWritable($org);
            $team = $this->teamRow($teamId, (string) $org['id'], true);
            $tmm = $this->tmm();
            foreach ($remove as $mid) {
                if (!\is_string($mid) || !self::validMemberId($mid) || $mid === $me['id']) throw new ApiException('bad_member');
                if (!$orgAdmin) { // Team-Admin: nicht den Org-Admin und nicht andere Team-Admins entfernen
                    $tgt = $this->db->one('SELECT m.role AS orole, x.role AS trole FROM ' . $this->m() . " m JOIN $tmm x ON x.member_id = m.id WHERE m.id = ? AND m.org_id = ? AND x.team_id = ?", [$mid, $org['id'], $team['id']]);
                    if (!$tgt || $tgt['orole'] === 'admin' || ($tgt['trole'] ?? 'member') === 'admin') throw new ApiException('forbidden', 403);
                }
                $this->db->exec("DELETE FROM $tmm WHERE team_id = ? AND member_id = ?", [$team['id'], $mid]);
            }
            foreach ($add as $a) {
                $mid = \is_array($a) ? (string) ($a['m'] ?? '') : ''; $w = \is_array($a) ? (string) ($a['wrapped'] ?? '') : '';
                if (!self::validMemberId($mid) || !self::validWrapped($w)) throw new ApiException('bad_member');
                $mem = $this->db->one('SELECT id' . ($this->hasInvCol() ? ', invited_team' : '') . ' FROM ' . $this->m() . " WHERE id = ? AND org_id = ? AND status = 'active'", [$mid, $org['id']]);
                if (!$mem) throw new ApiException('bad_member');
                // Team-Admin: nur Personen, die über dieses Team eingeladen wurden (oder schon darin sind) – nie beliebige Mitglieder der Organisation
                if (!$orgAdmin && (string) ($mem['invited_team'] ?? '') !== (string) $team['id']
                    && !$this->db->one("SELECT member_id FROM $tmm WHERE team_id = ? AND member_id = ?", [$team['id'], $mid])) throw new ApiException('forbidden', 403);
                $keep = $this->hasRoleCol() ? $this->db->one("SELECT role FROM $tmm WHERE team_id = ? AND member_id = ?", [$team['id'], $mid]) : null; // Rolle bleibt bei erneutem Verpacken erhalten
                // Seit 2.100.0 (SICHERHEIT): Ein Team-Admin darf den Teamschlüssel des Org-Admins und anderer Team-Admins nicht neu verpacken
                // (er könnte ihn sonst durch einen unbrauchbaren Wert ersetzen und sie aussperren) – wie schon beim Entfernen.
                // Der Client des Team-Admins verpackt beim Hinzufügen nur die neue Person; der normale Ablauf ist unberührt.
                if (!$orgAdmin && $mid !== (string) $me['id']) {
                    $tgt = $this->db->one('SELECT role FROM ' . $this->m() . ' WHERE id = ?', [$mid]);
                    if (($tgt && $tgt['role'] === 'admin') || ($keep && (string) $keep['role'] === 'admin')) throw new ApiException('forbidden', 403);
                }
                $this->db->exec("DELETE FROM $tmm WHERE team_id = ? AND member_id = ?", [$team['id'], $mid]);
                if ($this->hasRoleCol()) $this->db->exec("INSERT INTO $tmm (team_id, member_id, wrapped, role) VALUES (?, ?, ?, ?)", [$team['id'], $mid, $w, $keep ? (string) $keep['role'] : 'member']);
                else $this->db->exec("INSERT INTO $tmm (team_id, member_id, wrapped) VALUES (?, ?, ?)", [$team['id'], $mid, $w]);
            }
            $rev = (int) $team['rev'];
            if ($rotate !== null) {
                $vault = Support::blob($rotate['vault'] ?? null, self::MAX_VAULT);
                if ((int) ($rotate['rev'] ?? -1) !== $rev) throw new ApiException('conflict', 409, [], ['rev' => $rev, 'vault' => (string) $team['vault']]);
                $re = \is_array($rotate['rewrap'] ?? null) ? $rotate['rewrap'] : [];
                $have = array_column($this->db->all("SELECT member_id FROM $tmm WHERE team_id = ?", [$team['id']]), 'member_id');
                $ids = [];
                foreach ($re as $x) {
                    $mid = \is_array($x) ? (string) ($x['m'] ?? '') : ''; $w = \is_array($x) ? (string) ($x['wrapped'] ?? '') : '';
                    if (!self::validMemberId($mid) || !self::validWrapped($w)) throw new ApiException('bad_member');
                    $ids[$mid] = $w;
                }
                $a1 = array_keys($ids); $a2 = $have; sort($a1); sort($a2);
                if ($a1 !== $a2) throw new ApiException('rewrap_incomplete', 400);
                foreach ($ids as $mid => $w) $this->db->exec("UPDATE $tmm SET wrapped = ? WHERE team_id = ? AND member_id = ?", [$w, $team['id'], $mid]);
                $rev++;
                $this->db->exec('UPDATE ' . $this->tm() . ' SET vault = ?, rev = ?, updated_at = ? WHERE id = ?', [$vault, $rev, time(), $team['id']]);
                $this->dropPre((string) $org['id'], (string) $team['id']); // seit 2.83.0: neuer Teamschlüssel – vorbereitete Pakete mit dem alten Schlüssel sind ungültig
            }
            return ['rev' => $rev];
        });
    }

    /**
     * Seit 2.63.0: Team-Admin-Rolle vergeben/entziehen (nur Org-Admin). Ziel: aktives, reguläres Mitglied, das bereits im Team ist.
     * Der Org-Admin selbst braucht keine Rolle (er hat alle Rechte). Ohne Update 2.63.0 (Spalte fehlt): «update_required».
     */
    public function teamRole(string $accKey, string $teamId, string $memberId, bool $admin): array
    {
        if (!self::validMemberId($memberId)) throw new ApiException('not_found', 404);
        if (!$this->hasRoleCol()) throw new ApiException('update_required', 503);
        return $this->db->transaction(function () use ($accKey, $teamId, $memberId, $admin) {
            [, $org] = $this->ctx($accKey, true, true);
            $this->requireWritable($org);
            $team = $this->teamRow($teamId, (string) $org['id'], true);
            $t = $this->db->one('SELECT m.role AS orole, m.status FROM ' . $this->m() . ' m JOIN ' . $this->tmm() . ' x ON x.member_id = m.id WHERE m.id = ? AND m.org_id = ? AND x.team_id = ?', [$memberId, $org['id'], $team['id']]);
            if (!$t || $t['status'] !== 'active' || $t['orole'] === 'admin') throw new ApiException('bad_member');
            $this->db->exec('UPDATE ' . $this->tmm() . ' SET role = ? WHERE team_id = ? AND member_id = ?', [$admin ? 'admin' : 'member', $team['id'], $memberId]);
            return ['ok' => true];
        });
    }

    /* ------------------------------------------------------------ Mitglieder */

    /** Einladung (Admin): Der Code steht nur im Link (Fragment); gespeichert wird sein Hash. */
    public function invite(string $accKey, string $code, string $teamId = '', array $pre = []): array
    {
        if (!self::validCode($code)) throw new ApiException('bad_code');
        return $this->db->transaction(function () use ($accKey, $code, $teamId, $pre) {
            // Seit 2.63.0: Mit «team» darf auch der Team-Admin dieses Teams einladen; die Person wird dem Team vorgemerkt (invited_team).
            [$me, $org] = $this->ctx($accKey, $teamId === '', true);
            if ($teamId !== '') {
                $this->teamRow($teamId, (string) $org['id']);
                if ($me['role'] !== 'admin' && !$this->isTeamAdmin((string) $me['id'], $teamId)) throw new ApiException('forbidden', 403);
                if (!$this->hasInvCol()) throw new ApiException('update_required', 503);
                if ((int) $this->db->one('SELECT COUNT(*) AS n FROM ' . $this->m() . " WHERE org_id = ? AND status = 'invited' AND invited_team = ?", [$org['id'], $teamId])['n'] >= self::MAX_OPEN_INVITES) throw new ApiException('too_many_invites', 409);
            }
            $this->requireWritable($org);
            $m = $this->m();
            if ((int) $this->db->one("SELECT COUNT(*) AS n FROM $m WHERE org_id = ?", [$org['id']])['n'] >= self::MAX_MEMBERS) throw new ApiException('too_many_members', 409);
            $id = $this->newId($m, 9); $now = time();
            $this->db->exec("INSERT INTO $m (id, org_id, account_key, role, status, invite_hash, invite_exp, created_at) VALUES (?, ?, '', 'member', 'invited', ?, ?, ?)",
                [$id, $org['id'], hash('sha256', $code), $now + self::INVITE_DAYS * 86400, $now]);
            if ($teamId !== '') $this->db->exec("UPDATE $m SET invited_team = ? WHERE id = ?", [$teamId, $id]);
            $pj = $this->cleanPre($pre, $me, $org, $teamId);
            if ($pj !== '') $this->db->exec("UPDATE $m SET invite_pre = ? WHERE id = ?", [$pj, $id]); // seit 2.83.0
            return ['member' => $id, 'org' => $org['id'], 'expires' => $now + self::INVITE_DAYS * 86400];
        });
    }

    /** Neuer Code für eine noch offene Einladung (Admin). */
    public function reinvite(string $accKey, string $memberId, string $code, array $pre = []): array
    {
        if (!self::validCode($code) || !self::validMemberId($memberId)) throw new ApiException('bad_code');
        return $this->db->transaction(function () use ($accKey, $memberId, $code, $pre) {
            [$me, $org] = $this->ctx($accKey, false, true);
            $m = $this->m();
            $r = $this->db->one("SELECT id" . ($this->hasInvCol() ? ', invited_team' : '') . " FROM $m WHERE id = ? AND org_id = ? AND status = 'invited'" . $this->db->forUpdate(), [$memberId, $org['id']]);
            if (!$r) throw new ApiException('not_found', 404);
            // Seit 2.63.0: Team-Admins dürfen nur Einladungen erneuern, die über ihr eigenes Team ausgesprochen wurden.
            if ($me['role'] !== 'admin' && !($this->hasInvCol() && (string) ($r['invited_team'] ?? '') !== '' && $this->isTeamAdmin((string) $me['id'], (string) $r['invited_team']))) throw new ApiException('forbidden', 403);
            $this->requireWritable($org);
            $exp = time() + self::INVITE_DAYS * 86400;
            $this->db->exec("UPDATE $m SET invite_hash = ?, invite_exp = ? WHERE id = ?", [hash('sha256', $code), $exp, $memberId]);
            // Seit 2.83.0: Die alten Pakete gehören zum alten Schlüsselteil – ersetzen (ohne neue Pakete: leeren, Zuordnung dann wie bisher durch einen Admin).
            if ($this->hasPreCol()) $this->db->exec("UPDATE $m SET invite_pre = ? WHERE id = ?", [$this->cleanPre($pre, $me, $org, (string) ($r['invited_team'] ?? '')), $memberId]);
            return ['member' => $memberId, 'org' => $org['id'], 'expires' => $exp];
        });
    }

    /** Einladung annehmen (Konto bereits verifiziert): Konto wird Mitglied; $pub = öffentlicher ECDH-Schlüssel des Kontos. */
    public function join(string $accKey, string $orgId, string $memberId, string $code, string $pub, array $claims = []): array
    {
        if (!self::validPub($pub) || !self::validCode($code) || !self::validMemberId($memberId) || !Support::validId($orgId)) throw new ApiException('bad_invite', 400);
        return $this->db->transaction(function () use ($accKey, $orgId, $memberId, $code, $pub, $claims) {
            $m = $this->m();
            $r = $this->db->one("SELECT * FROM $m WHERE id = ? AND org_id = ? AND status = 'invited'" . $this->db->forUpdate(), [$memberId, $orgId]);
            if (!$r || !hash_equals((string) $r['invite_hash'], hash('sha256', $code)) || (int) $r['invite_exp'] < time()) throw new ApiException('bad_invite', 400);
            // Seit 2.68.0: Mehrfach-Mitgliedschaft – abgelehnt wird nur noch die doppelte Mitgliedschaft in DERSELBEN Organisation (und ein Höchstwert).
            if ($this->db->one("SELECT id FROM $m WHERE account_key = ? AND org_id = ? AND status = 'active'", [$accKey, $orgId])) throw new ApiException('already_member', 409);
            if (\count($this->memberships($accKey)) >= self::MAX_ORGS_PER_ACCOUNT) throw new ApiException('too_many_orgs', 409);
            $org = $this->orgRow($orgId, true);
            $this->requireWritable($org);
            $this->db->exec("UPDATE $m SET account_key = ?, status = 'active', pub = ?, invite_hash = '', invite_exp = 0 WHERE id = ?", [$accKey, $pub, $memberId]);
            // Seit 2.83.0: Vorbereitete Teams sofort zuordnen. Das Mitglied hat die Pakete im Browser geöffnet und den Teamschlüssel für den eigenen Schlüssel
            // neu verpackt («claims»). Nur Teams, die in der Einladung vorgesehen waren; die Rolle bestimmt allein die Einladung. Fehlt etwas, übernimmt wie bisher ein Admin.
            if ($this->hasPreCol()) {
                $pre = self::readPre((string) ($r['invite_pre'] ?? '')); $tmm = $this->tmm();
                foreach ($claims as $c) {
                    $t = \is_array($c) ? (string) ($c['t'] ?? '') : ''; $w = \is_array($c) ? (string) ($c['w'] ?? '') : '';
                    if (!self::validWrapped($w)) continue;
                    foreach ($pre as $p) {
                        if ($p['t'] !== $t || !$this->db->one('SELECT id FROM ' . $this->tm() . ' WHERE id = ? AND org_id = ?', [$t, $orgId])) continue;
                        $this->db->exec("DELETE FROM $tmm WHERE team_id = ? AND member_id = ?", [$t, $memberId]);
                        if ($this->hasRoleCol()) $this->db->exec("INSERT INTO $tmm (team_id, member_id, wrapped, role) VALUES (?, ?, ?, ?)", [$t, $memberId, $w, $p['a'] === 1 ? 'admin' : 'member']);
                        else $this->db->exec("INSERT INTO $tmm (team_id, member_id, wrapped) VALUES (?, ?, ?)", [$t, $memberId, $w]);
                    }
                }
                $this->db->exec("UPDATE $m SET invite_pre = '' WHERE id = ?", [$memberId]);
            }
            return ['ok' => true];
        });
    }

    /**
     * Seit 2.83.0: Vorbereitete Teampakete einer offenen Einladung (für den Beitritt). Nur mit gültigem Einladungscode; verbraucht nichts.
     * @return array{pre:array}
     */
    public function inviteInfo(string $orgId, string $memberId, string $code): array
    {
        if (!self::validCode($code) || !self::validMemberId($memberId) || !Support::validId($orgId)) throw new ApiException('bad_invite', 400);
        $r = $this->db->one('SELECT * FROM ' . $this->m() . " WHERE id = ? AND org_id = ? AND status = 'invited'", [$memberId, $orgId]);
        if (!$r || !hash_equals((string) $r['invite_hash'], hash('sha256', $code)) || (int) $r['invite_exp'] < time()) throw new ApiException('bad_invite', 400);
        return ['pre' => $this->hasPreCol() ? self::readPre((string) ($r['invite_pre'] ?? '')) : []];
    }

    /** Seit 2.83.0: vorbereitete Pakete eines Teams aus allen offenen Einladungen der Organisation entfernen (Teamschlüssel wurde gewechselt). */
    private function dropPre(string $orgId, string $teamId): void
    {
        if (!$this->hasPreCol()) return;
        $m = $this->m();
        foreach ($this->db->all("SELECT id, invite_pre FROM $m WHERE org_id = ? AND status = 'invited' AND invite_pre <> ''", [$orgId]) as $r) {
            $keep = array_values(array_filter(self::readPre((string) $r['invite_pre']), static fn ($p) => $p['t'] !== $teamId));
            $this->db->exec("UPDATE $m SET invite_pre = ? WHERE id = ?", [$keep ? (string) json_encode($keep, JSON_UNESCAPED_SLASHES) : '', $r['id']]);
        }
    }

    /** Mitglied entfernen (Admin). Der Client dreht vorher die Teamschlüssel (teamSet mit rotate). */
    public function memberRemove(string $accKey, string $memberId): void
    {
        if (!self::validMemberId($memberId)) throw new ApiException('not_found', 404);
        $this->db->transaction(function () use ($accKey, $memberId) {
            [$me, $org] = $this->ctx($accKey, true, true);
            if ($memberId === $me['id']) throw new ApiException('forbidden', 403);
            $r = $this->db->one('SELECT id FROM ' . $this->m() . ' WHERE id = ? AND org_id = ?', [$memberId, $org['id']]);
            if (!$r) throw new ApiException('not_found', 404);
            $this->db->exec('DELETE FROM ' . $this->tmm() . ' WHERE member_id = ?', [$memberId]);
            $this->db->exec('DELETE FROM ' . $this->m() . ' WHERE id = ?', [$memberId]);
        });
    }

    /**
     * Konto wird gelöscht: Mitgliedschaft entfernen. Admin-Konten müssen zuerst die Organisation löschen.
     * Läuft innerhalb der Konto-Transaktion (FormApi::accDelete) und öffnet deshalb selbst keine Transaktion.
     */
    public function dropAccount(string $accKey): void
    {
        // Seit 2.68.0: ALLE Mitgliedschaften des Kontos entfernen; ist das Konto Admin einer Organisation, wird nichts gelöscht.
        $all = $this->db->all('SELECT * FROM ' . $this->m() . ' WHERE account_key = ?', [$accKey]);
        if (!$all) return;
        foreach ($all as $me) if ($me['role'] === 'admin') throw new ApiException('org_admin', 409);
        foreach ($all as $me) {
            $this->db->exec('DELETE FROM ' . $this->tmm() . ' WHERE member_id = ?', [$me['id']]);
            $this->db->exec('DELETE FROM ' . $this->m() . ' WHERE id = ?', [$me['id']]);
        }
    }

    /**
     * Seit 2.68.0: Mitglied verlässt die (gewählte) Organisation selbst. Admins nicht – sie löschen zuerst die Organisation.
     * Hinweis: Der Teamschlüssel bleibt dem Austretenden bekannt (wie bei jeder Entfernung); der Admin kann ihn über die Team-Verwaltung erneuern.
     */
    public function leave(string $accKey): void
    {
        $this->db->transaction(function () use ($accKey) {
            [$me] = $this->ctx($accKey, false, true);
            if ($me['role'] === 'admin') throw new ApiException('org_admin', 409);
            $this->db->exec('DELETE FROM ' . $this->tmm() . ' WHERE member_id = ?', [$me['id']]);
            $this->db->exec('DELETE FROM ' . $this->m() . ' WHERE id = ?', [$me['id']]);
        });
    }

    /* ------------------------------------------------------- Beitritt per Code (seit 2.105.0) */

    /**
     * Seit 2.105.0 (additiv): Der Org-Admin schaltet einen Beitrittscode ein. Der Code entsteht im Browser und liegt nur verschlüsselt im
     * Organisations-Tresor. Der Server kennt nur den SHA-256 einer daraus abgeleiteten Kennung («lookup») sowie den mit einem Code-Schlüssel
     * verschlüsselten Namen der Organisation («info»). Wer den Code eingibt, stellt eine Anfrage (status «requested»); Mitglied wird nur,
     * wen der Org-Admin freigibt. Name und Login der anfragenden Person liegen verschlüsselt in «join_note» (für den Server unlesbar).
     * BACKWARD COMPATIBILITY: Ohne Update 2.105.0 (Spalten fehlen) melden die Aktionen «update_required»; alles andere bleibt unverändert.
     */
    public const MAX_OPEN_REQ = 50; // offene Anfragen je Organisation (Missbrauchsbremse)
    public const REQ_DAYS = 30;     // unbearbeitete Anfragen verfallen danach
    private function hasJoin(): bool { return $this->hasCol($this->o(), 'join_hash') && $this->hasCol($this->m(), 'join_note'); }
    /** Seit 2.149.0: Spalten join_freq/join_hour/join_sent vorhanden (Update 2.149.0). BACKWARD COMPATIBILITY: ohne Update bleibt die Info-Mail wie bisher (sofort). */
    private function hasJoinFreq(): bool { return $this->hasCol($this->o(), 'join_freq') && $this->hasCol($this->o(), 'join_sent'); }
    private static function cleanFreq(string $f): string { return \in_array($f, ['off', 'now', 'day'], true) ? $f : ''; }
    private static function validBlob(string $b): bool { return preg_match('/\A[A-Za-z0-9_-]{30,1900}\z/D', $b) === 1; }

    /**
     * Code ein-/ausschalten, erneuern und Info-Mail-Adresse setzen (nur Org-Admin). $lookup = '' schaltet aus; $mail = '' = keine Info-Mail.
     * Seit 2.149.0: $freq ('off' | 'now' | 'day') und $hour (0 bis 23) legen fest, wann die Info-Mail kommt. null = unverändert lassen
     * (BACKWARD COMPATIBILITY: ältere Aufrufe ohne diese Angaben ändern die Einstellung nicht). Ausschalten des Codes setzt die Häufigkeit zurück.
     */
    public function joinSet(string $accKey, string $lookup, string $info, string $mail, ?string $freq = null, ?int $hour = null): array
    {
        if (!$this->hasJoin()) throw new ApiException('update_required', 503);
        if ($lookup !== '' && (!self::validCode($lookup) || !self::validBlob($info))) throw new ApiException('bad_code');
        return $this->db->transaction(function () use ($accKey, $lookup, $info, $mail, $freq, $hour) {
            [, $org] = $this->ctx($accKey, true, true);
            if ($lookup !== '') $this->requireWritable($org);
            $this->db->exec('UPDATE ' . $this->o() . ' SET join_hash = ?, join_info = ?, join_mail = ? WHERE id = ?',
                [$lookup !== '' ? hash('sha256', $lookup) : '', $lookup !== '' ? $info : '', $mail, $org['id']]);
            if ($this->hasJoinFreq()) {
                $was = self::cleanFreq((string) ($org['join_freq'] ?? ''));
                if ($lookup === '') $this->db->exec('UPDATE ' . $this->o() . " SET join_freq = '' WHERE id = ?", [$org['id']]);
                elseif ($freq !== null) {
                    $f = $mail === '' ? 'off' : self::cleanFreq($freq);
                    $h = max(0, min(23, $hour ?? (int) ($org['join_hour'] ?? 7)));
                    // Wechsel auf «täglich»: Die erste Zusammenfassung zählt erst Anfragen ab jetzt (frühere wurden schon sofort gemeldet).
                    $sent = $f === 'day' && $was !== 'day' ? time() : (int) ($org['join_sent'] ?? 0);
                    $this->db->exec('UPDATE ' . $this->o() . ' SET join_freq = ?, join_hour = ?, join_sent = ? WHERE id = ?', [$f, $h, $sent, $org['id']]);
                }
            }
            return ['ok' => true];
        });
    }

    /** Organisation zu einem Code finden (für die Bestätigung «Organisation: …» vor dem Absenden). Verbraucht nichts. */
    public function joinInfo(string $lookup): array
    {
        if (!$this->hasJoin() || !self::validCode($lookup)) throw new ApiException('not_found', 404);
        $o = $this->db->one('SELECT id, join_info FROM ' . $this->o() . " WHERE join_hash = ? AND join_hash <> ''", [hash('sha256', $lookup)]);
        if (!$o) throw new ApiException('not_found', 404);
        return ['org' => (string) $o['id'], 'info' => (string) $o['join_info']];
    }

    /**
     * Anfrage stellen (Konto bereits verifiziert). Eine erneute Anfrage desselben Kontos ersetzt die offene (kein Duplikat, keine zweite Info-Mail).
     * @return array{member:string,org:string,mail:string} «mail» = Adresse für die Info-Mail an den Admin (leer = keine)
     */
    public function joinRequest(string $accKey, string $lookup, string $pub, string $note, string $mine = ''): array
    {
        if (!$this->hasJoin()) throw new ApiException('update_required', 503);
        if (!self::validCode($lookup) || !self::validPub($pub) || !self::validBlob($note) || \strlen($note) > 1200 || ($mine !== '' && (!self::validBlob($mine) || \strlen($mine) > 780))) throw new ApiException('bad_code', 400);
        // «mine» = Name der Organisation, verschlüsselt für den öffentlichen Schlüssel der anfragenden Person (nur sie kann ihn lesen; Anzeige «Anfrage an …»)
        $note = $mine !== '' ? $note . '.' . $mine : $note;
        return $this->db->transaction(function () use ($accKey, $lookup, $pub, $note) {
            $o = $this->db->one('SELECT * FROM ' . $this->o() . " WHERE join_hash = ? AND join_hash <> ''" . $this->db->forUpdate(), [hash('sha256', $lookup)]);
            if (!$o) throw new ApiException('not_found', 404);
            $this->requireWritable($o);
            $m = $this->m(); $now = time(); $exp = $now + self::REQ_DAYS * 86400;
            if ($this->db->one("SELECT id FROM $m WHERE account_key = ? AND org_id = ? AND status = 'active'", [$accKey, $o['id']])) throw new ApiException('already_member', 409);
            if (\count($this->memberships($accKey)) >= self::MAX_ORGS_PER_ACCOUNT) throw new ApiException('too_many_orgs', 409);
            $ex = $this->db->one("SELECT id FROM $m WHERE account_key = ? AND org_id = ? AND status = 'requested'", [$accKey, $o['id']]);
            if ($ex) {
                $this->db->exec("UPDATE $m SET pub = ?, join_note = ?, invite_exp = ? WHERE id = ?", [$pub, $note, $exp, $ex['id']]);
                return ['member' => (string) $ex['id'], 'org' => (string) $o['id'], 'mail' => ''];
            }
            if ((int) $this->db->one("SELECT COUNT(*) AS n FROM $m WHERE org_id = ? AND status = 'requested' AND invite_exp >= ?", [$o['id'], $now])['n'] >= self::MAX_OPEN_REQ) throw new ApiException('too_many_requests', 409);
            if ((int) $this->db->one("SELECT COUNT(*) AS n FROM $m WHERE org_id = ?", [$o['id']])['n'] >= self::MAX_MEMBERS) throw new ApiException('too_many_members', 409);
            $id = $this->newId($m, 9);
            $this->db->exec("INSERT INTO $m (id, org_id, account_key, role, status, pub, invite_exp, join_note, created_at) VALUES (?, ?, ?, 'member', 'requested', ?, ?, ?, ?)",
                [$id, $o['id'], $accKey, $pub, $exp, $note, $now]);
            // Seit 2.149.0: Sofort-Mail nur bei «sofort» bzw. nicht festgelegt (bisheriges Verhalten). «täglich» meldet die Anfrage in der Zusammenfassung.
            $f = $this->hasJoinFreq() ? self::cleanFreq((string) ($o['join_freq'] ?? '')) : '';
            return ['member' => $id, 'org' => (string) $o['id'], 'mail' => $f === '' || $f === 'now' ? (string) ($o['join_mail'] ?? '') : ''];
        });
    }

    /** Eigene offene Anfrage zurückziehen. */
    public function joinWithdraw(string $accKey, string $memberId): void
    {
        if (!self::validMemberId($memberId) || !$this->hasJoin()) throw new ApiException('not_found', 404);
        $n = $this->db->exec('DELETE FROM ' . $this->m() . " WHERE id = ? AND account_key = ? AND status = 'requested'", [$memberId, $accKey]);
        if ($n < 1) throw new ApiException('not_found', 404);
    }

    /** Anfrage freigeben oder ablehnen (nur Org-Admin). Die Teamzuordnung macht der Browser des Admins direkt danach (Teamschlüssel verpacken). */
    public function joinDecide(string $accKey, string $memberId, bool $accept): array
    {
        if (!self::validMemberId($memberId) || !$this->hasJoin()) throw new ApiException('not_found', 404);
        return $this->db->transaction(function () use ($accKey, $memberId, $accept) {
            [, $org] = $this->ctx($accKey, true, true);
            $m = $this->m();
            $r = $this->db->one("SELECT * FROM $m WHERE id = ? AND org_id = ? AND status = 'requested'" . $this->db->forUpdate(), [$memberId, $org['id']]);
            if (!$r) throw new ApiException('not_found', 404);
            if (!$accept) { $this->db->exec("DELETE FROM $m WHERE id = ?", [$memberId]); return ['ok' => true]; }
            $this->requireWritable($org);
            if ((int) $r['invite_exp'] < time()) { $this->db->exec("DELETE FROM $m WHERE id = ?", [$memberId]); throw new ApiException('request_expired', 410); }
            if ($this->db->one("SELECT id FROM $m WHERE account_key = ? AND org_id = ? AND status = 'active'", [$r['account_key'], $org['id']])) {
                $this->db->exec("DELETE FROM $m WHERE id = ?", [$memberId]); throw new ApiException('already_member', 409);
            }
            if (\count($this->memberships((string) $r['account_key'])) >= self::MAX_ORGS_PER_ACCOUNT) throw new ApiException('too_many_orgs', 409);
            $this->db->exec("UPDATE $m SET status = 'active', join_note = '', invite_exp = 0 WHERE id = ?", [$memberId]);
            return ['ok' => true];
        });
    }

    /**
     * Stimmt der in der Anfrage angegebene Login mit dem anfragenden Konto überein? (nur Org-Admin). $loginKey = Konto-Schlüssel des Logins,
     * vom Aufrufer berechnet. Der Login wird dafür nicht gespeichert; geprüft wird nur «gleich / nicht gleich».
     */
    public function joinCheck(string $accKey, string $memberId, string $loginKey): bool
    {
        if (!self::validMemberId($memberId) || !$this->hasJoin()) throw new ApiException('not_found', 404);
        [, $org] = $this->ctx($accKey, true);
        $r = $this->db->one('SELECT account_key FROM ' . $this->m() . " WHERE id = ? AND org_id = ? AND status = 'requested'", [$memberId, $org['id']]);
        if (!$r) throw new ApiException('not_found', 404);
        return $loginKey !== '' && hash_equals((string) $r['account_key'], $loginKey);
    }

    /** @return array<int,array{org:string,member:string,created:int,mine:string}> eigene, noch gültige Anfragen */
    private function myRequests(string $accKey): array
    {
        if (!$this->hasJoin()) return [];
        $rows = $this->db->all('SELECT id, org_id, created_at, join_note FROM ' . $this->m() . " WHERE account_key = ? AND status = 'requested' AND invite_exp >= ? ORDER BY created_at", [$accKey, time()]);
        return array_map(static fn ($r) => ['org' => (string) $r['org_id'], 'member' => (string) $r['id'], 'created' => (int) $r['created_at'], 'mine' => (string) (explode('.', (string) $r['join_note'], 2)[1] ?? '')], $rows);
    }

    /**
     * Seit 2.149.0: Tägliche Zusammenfassung der Beitrittsanfragen (Cron, stündlich). Fällig sind Organisationen mit Häufigkeit «täglich»,
     * eingeschaltetem Code und Adresse, deren gewählte Stunde (Europe/Zurich) heute erreicht ist und die heute noch keine Zusammenfassung hatten.
     * $send(string $mailMitSprache, int $neu, int $offen): bool versendet. Gezählt werden nur neue, noch offene Anfragen seit der letzten
     * Zusammenfassung. Ohne neue Anfragen kommt keine Mail. Den Versand markiert ein bedingtes UPDATE vor dem Senden (kein doppelter Versand,
     * auch wenn zwei Cron-Aufrufe gleichzeitig laufen). Keine Personendaten: der Server kennt nur die Anzahl.
     * @return int Anzahl versendeter Mails
     */
    public function joinDigest(int $now, callable $send): int
    {
        if (!$this->hasJoin() || !$this->hasJoinFreq()) return 0;
        $tz = new \DateTimeZone('Europe/Zurich'); $m = $this->m(); $n = 0;
        foreach ($this->db->all('SELECT id, join_mail, join_hour, join_sent FROM ' . $this->o() . " WHERE join_freq = 'day' AND join_mail <> '' AND join_hash <> ''") as $o) {
            $h = max(0, min(23, (int) $o['join_hour'])); $last = (int) $o['join_sent'];
            $due = (new \DateTimeImmutable('@' . $now))->setTimezone($tz)->setTime($h, 0)->getTimestamp();
            if ($now < $due || $last >= $due) continue;
            $new = (int) ($this->db->one("SELECT COUNT(*) AS n FROM $m WHERE org_id = ? AND status = 'requested' AND invite_exp >= ? AND created_at > ?", [$o['id'], $now, $last])['n'] ?? 0);
            $open = (int) ($this->db->one("SELECT COUNT(*) AS n FROM $m WHERE org_id = ? AND status = 'requested' AND invite_exp >= ?", [$o['id'], $now])['n'] ?? 0);
            if ($this->db->exec('UPDATE ' . $this->o() . ' SET join_sent = ? WHERE id = ? AND join_sent = ?', [$now, $o['id'], $last]) < 1) continue;
            if ($new > 0) { try { if ($send((string) $o['join_mail'], $new, $open)) $n++; } catch (\Throwable) { /* best effort */ } }
        }
        return $n;
    }

    /** Aufräumen: abgelaufene Einladungen, Organisationen ohne Lizenz oder seit über 180 Tagen abgelaufen. */
    public function cleanup(): int
    {
        $n = $this->db->exec('DELETE FROM ' . $this->m() . " WHERE status IN ('invited', 'requested') AND invite_exp < ?", [time()]); // seit 2.105.0 auch abgelaufene Beitrittsanfragen
        foreach ($this->db->all('SELECT id, license_seq FROM ' . $this->o()) as $o) {
            $l = $this->db->one('SELECT * FROM ' . $this->db->t('licenses') . ' WHERE seq = ?', [$o['license_seq']]);
            if (!$l || ((int) $l['valid_until'] > 0 && (int) $l['valid_until'] < time() - 180 * 86400 && (int) $l['valid_until'] < 4102444800)) {
                $this->db->transaction(fn () => $this->purge((string) $o['id']));
                $n++;
            }
        }
        return $n;
    }
}
