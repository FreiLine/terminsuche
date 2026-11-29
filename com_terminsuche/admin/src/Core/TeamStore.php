<?php
/**
 * terminsuche – Team-Bereich (Premium, Plan «Team», seit 2.33.0).
 *
 * Ein Team-Bereich ist ein gemeinsamer, im BROWSER verschlüsselter Tresor (Liste der Umfragen eines Teams,
 * später Team-Branding und Vorlagen). Der Server speichert nur den verschlüsselten Block, den Hash eines Zugriffs-
 * tokens und die Verknüpfung zur Lizenz (für Gültigkeit). Der Schlüssel und das Token stehen nur im Einladungslink
 * (URL-Fragment) und erreichen den Server nie im Klartext (das Token nur zur Prüfung, gespeichert als SHA-256).
 * Keine Verbindung zu Umfragedaten; der Server sieht nicht, welche Umfragen im Tresor liegen.
 *
 * Plätze: Die Anzahl Mitglieder lässt sich im Zero-Knowledge-Modell technisch nicht erzwingen; sie ist Teil des
 * Vertrags (Abrechnung nach Plätzen), nicht der Technik.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

final class TeamStore
{
    public const MAX_VAULT = 260000;   // Zeichen des verschlüsselten Blocks (Base64url)
    public const MAX_BODY  = 270000;
    public const PLANS     = ['team', 'org']; // 2.42.0: Organisation schliesst Team-Funktionen ein

    public function __construct(private Db $db, private LicenseService $licenses) {}

    private function t(): string { return $this->db->t('teams'); }

    private static function validToken(string $t): bool { return preg_match('/\A[A-Za-z0-9_-]{16,64}\z/D', $t) === 1; }

    /** Lizenz muss zum Plan «Team» gehören und aktiv (oder in Kulanzfrist) sein. */
    private function licenseFor(string $key): array
    {
        $lic = $this->licenses->byKey($key);
        if (!$lic) throw new ApiException('unknown_key', 404);
        if (!\in_array($lic['plan'], self::PLANS, true)) throw new ApiException('plan_required', 403);
        if (!\in_array($this->licenses->state($lic), ['active', 'grace'], true)) throw new ApiException('license_inactive', 402);
        return $lic;
    }

    /** @return array{id:string} */
    /**
     * Seit 2.128.0 (SICHERHEIT): Einen bestehenden Team-Bereich ersetzen (löscht den bisherigen Tresor) darf nur, wer den Verwaltungscode kennt.
     * Vorher genügte der Lizenzschlüssel, den Team-Mitglieder kennen. Erstmaliges Anlegen geht weiterhin mit dem Schlüssel allein.
     */
    public function create(string $licenseKey, string $token, string $vault, bool $replace, string $adminCode = ''): array
    {
        if (!self::validToken($token)) throw new ApiException('bad_token');
        $vault = Support::blob($vault, self::MAX_VAULT);
        $lic = $this->licenseFor($licenseKey);
        return $this->db->transaction(function () use ($lic, $token, $vault, $replace, $adminCode) {
            $t = $this->t();
            $ex = $this->db->one("SELECT id FROM $t WHERE license_seq = ?" . $this->db->forUpdate(), [$lic['seq']]);
            if ($ex && !$replace) throw new ApiException('exists', 409);
            if ($ex) LicenseService::requireAdmin($lic, $adminCode);
            if ($ex) $this->db->exec("DELETE FROM $t WHERE license_seq = ?", [$lic['seq']]);
            do { $id = Support::randomId(12); } while ($this->db->one("SELECT id FROM $t WHERE id = ?", [$id]));
            $now = time();
            $this->db->exec("INSERT INTO $t (id, license_seq, token_hash, vault, rev, created_at, updated_at) VALUES (?, ?, ?, ?, 1, ?, ?)",
                [$id, $lic['seq'], hash('sha256', $token), $vault, $now, $now]);
            return ['id' => $id];
        });
    }

    private function row(string $id, string $token, bool $lock = false): array
    {
        if (!Support::validId($id) || !self::validToken($token)) throw new ApiException('not_found', 404);
        $r = $this->db->one('SELECT * FROM ' . $this->t() . ' WHERE id = ?' . ($lock ? $this->db->forUpdate() : ''), [$id]);
        if (!$r || !hash_equals((string) $r['token_hash'], hash('sha256', $token))) throw new ApiException('not_found', 404);
        return $r;
    }

    private function licState(int $seq): array
    {
        $l = $this->db->one('SELECT * FROM ' . $this->db->t('licenses') . ' WHERE seq = ?', [$seq]);
        if (!$l) return ['state' => 'expired', 'seats' => 0, 'validUntil' => 0];
        $l['valid_until'] = (int) $l['valid_until'];
        return ['state' => $this->licenses->state($l), 'seats' => (int) $l['seats'], 'validUntil' => $l['valid_until']];
    }

    /** Lesen bleibt auch nach Ablauf der Lizenz möglich (nur Speichern ist gesperrt). */
    public function get(string $id, string $token): array
    {
        $r = $this->row($id, $token);
        return ['vault' => (string) $r['vault'], 'rev' => (int) $r['rev'], 'license' => $this->licState((int) $r['license_seq'])];
    }

    public function save(string $id, string $token, string $vault, int $rev): array
    {
        $vault = Support::blob($vault, self::MAX_VAULT);
        return $this->db->transaction(function () use ($id, $token, $vault, $rev) {
            $r = $this->row($id, $token, true);
            $ls = $this->licState((int) $r['license_seq']);
            if (!\in_array($ls['state'], ['active', 'grace'], true)) throw new ApiException('license_inactive', 402);
            if ((int) $r['rev'] !== $rev) throw new ApiException('conflict', 409, [], ['rev' => (int) $r['rev']]);
            $n = $rev + 1;
            $this->db->exec('UPDATE ' . $this->t() . ' SET vault = ?, rev = ?, updated_at = ? WHERE id = ?', [$vault, $n, time(), $id]);
            return ['rev' => $n];
        });
    }

    public function delete(string $id, string $token): void
    {
        $this->row($id, $token);
        $this->db->exec('DELETE FROM ' . $this->t() . ' WHERE id = ?', [$id]);
    }
}
