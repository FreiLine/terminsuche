<?php
/**
 * Übernimmt Umfragen (f/data/<ID>/) und Konten (f/accounts/<HMAC>.json) aus dem alten
 * Dateiformat unverändert in die Datenbank.
 *
 * BACKWARD COMPATIBILITY: verschlüsselte Blobs, Antwort-IDs, Datumsangaben, Admin-Hash und
 * Kontodaten (Salt, Hashes, verschlüsselter Tresor) werden 1:1 übernommen. Danach wird die
 * alte Ablage in «.imported» umbenannt: Die alte f/api.php findet sie nicht mehr.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

final class FormImporter
{
    public function __construct(private Db $db) {}

    private static function readLocked(string $file): ?string
    {
        $fh = @fopen($file, 'rb'); if (!$fh) return null;
        try { flock($fh, LOCK_SH); $s = (string) stream_get_contents($fh); flock($fh, LOCK_UN); } finally { fclose($fh); }
        return $s;
    }

    /** @return 'imported'|'exists'|'expired'|'invalid'|'missing' */
    public function importForm(string $dir, string $id): string
    {
        if ($dir === '' || !Support::validId($id)) return 'missing';
        $path = rtrim($dir, '/') . '/' . $id;
        if (!is_dir($path) || !is_file($path . '/meta.json')) return 'missing';
        $forms = $this->db->t('forms'); $resp = $this->db->t('form_responses');
        if ($this->db->one("SELECT id FROM $forms WHERE id = ?", [$id])) { @rename($path, $path . '.imported'); return 'exists'; }
        $meta = json_decode((string) self::readLocked($path . '/meta.json'), true);
        $blob = self::readLocked($path . '/form.blob');
        if (!\is_array($meta) || !\is_string($meta['adminHash'] ?? null) || !\is_string($blob) || $blob === '') return 'invalid';
        if (time() > (int) ($meta['expiresAt'] ?? 0)) return 'expired';
        $rows = []; $seen = [];
        foreach (preg_split('/\n/', (string) self::readLocked($path . '/responses.jsonl')) ?: [] as $line) {
            $r = json_decode(trim($line), true);
            // wie readResponses() in f/api.php: nur Einträge mit id und blob zählen
            if (!\is_array($r) || !\is_string($r['id'] ?? null) || !\is_string($r['blob'] ?? null)) continue;
            $rid = $r['id'];
            if (!Support::validId($rid) || isset($seen[$rid])) { do { $rid = Support::randomId(12); } while (isset($seen[$rid])); }
            $seen[$rid] = true;
            $rows[] = [$id, $rid, $r['blob'], substr((string) ($r['d'] ?? ''), 0, 10)];
        }
        try {
            $this->db->transaction(function () use ($id, $meta, $blob, $rows, $forms, $resp) {
                $this->db->exec("INSERT INTO $forms (id, data, admin_hash, closed, responses_count, created_at, expires_at, source) VALUES (?, ?, ?, ?, ?, ?, ?, 'import')",
                    [$id, $blob, $meta['adminHash'], !empty($meta['closed']) ? 1 : 0, \count($rows), (int) ($meta['createdAt'] ?? time()), (int) $meta['expiresAt']]);
                foreach ($rows as $r) $this->db->exec("INSERT INTO $resp (form_id, response_id, data, day) VALUES (?, ?, ?, ?)", $r);
            });
        } catch (\Throwable) {
            if (!$this->db->one("SELECT id FROM $forms WHERE id = ?", [$id])) return 'invalid';
        }
        @rename($path, $path . '.imported');
        return 'imported';
    }

    /** Konto übernehmen. $key = HMAC-Dateiname (64 Hex-Zeichen). */
    public function importAccount(string $dir, string $key): string
    {
        if ($dir === '' || preg_match('/\A[a-f0-9]{64}\z/D', $key) !== 1) return 'missing';
        $file = rtrim($dir, '/') . '/' . $key . '.json';
        if (!is_file($file)) return 'missing';
        $t = $this->db->t('accounts');
        if ($this->db->one("SELECT account_key FROM $t WHERE account_key = ?", [$key])) { @rename($file, $file . '.imported'); return 'exists'; }
        $json = (string) self::readLocked($file);
        $acc = json_decode($json, true);
        if (!\is_array($acc) || !\is_string($acc['salt'] ?? null)) return 'invalid';
        try {
            $this->db->exec("INSERT INTO $t (account_key, data, last_seen) VALUES (?, ?, ?)", [$key, (string) json_encode($acc, JSON_UNESCAPED_SLASHES), (int) ($acc['lastSeen'] ?? 0)]);
        } catch (\Throwable) {
            if (!$this->db->one("SELECT account_key FROM $t WHERE account_key = ?", [$key])) return 'invalid';
        }
        @rename($file, $file . '.imported');
        return 'imported';
    }

    /** Alles übernehmen (Backend-Button). */
    public function importAll(string $formDir, string $accDir): array
    {
        $c = ['forms' => 0, 'accounts' => 0, 'expired' => 0, 'invalid' => 0];
        foreach (glob(rtrim($formDir, '/') . '/*', GLOB_ONLYDIR) ?: [] as $d) {
            $r = $this->importForm($formDir, basename($d));
            if ($r === 'imported' || $r === 'exists') $c['forms']++; elseif (isset($c[$r])) $c[$r]++;
        }
        foreach (glob(rtrim($accDir, '/') . '/*.json') ?: [] as $f) {
            $r = $this->importAccount($accDir, basename($f, '.json'));
            if ($r === 'imported' || $r === 'exists') $c['accounts']++; elseif (isset($c[$r])) $c[$r]++;
        }
        return $c;
    }

    public static function pending(string $formDir, string $accDir): array
    {
        $f = 0; foreach (glob(rtrim($formDir, '/') . '/*', GLOB_ONLYDIR) ?: [] as $d) if (Support::validId(basename($d))) $f++;
        $a = $accDir !== '' ? \count(glob(rtrim($accDir, '/') . '/*.json') ?: []) : 0;
        return ['forms' => $formDir !== '' ? $f : 0, 'accounts' => $a];
    }

    /** Sicherung entfernen (nach Löschen / nach erfolgreicher Kontoaktion). */
    public static function removeFormBackup(string $dir, string $id): void
    {
        if ($dir === '' || !Support::validId($id)) return;
        $p = rtrim($dir, '/') . '/' . $id . '.imported';
        if (!is_dir($p)) return;
        foreach (['meta.json', 'form.blob', 'responses.jsonl', 'responses.tmp'] as $f) @unlink($p . '/' . $f);
        @rmdir($p);
    }
    public static function removeAccountBackup(string $dir, string $key): void
    {
        if ($dir === '' || preg_match('/\A[a-f0-9]{64}\z/D', $key) !== 1) return;
        @unlink(rtrim($dir, '/') . '/' . $key . '.json.imported');
    }
}
