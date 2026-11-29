<?php
/**
 * Übernimmt bestehende Terminsuchen aus dem alten Dateiformat (data/<ID>.json von
 * terminsuche.ch bzw. t/data/) unverändert in die Datenbank.
 *
 * BACKWARD COMPATIBILITY: Die verschlüsselten Blobs werden 1:1 übernommen (nie umgeschrieben).
 * Stimmen ohne gültige historische voteId erhalten beim Import einmalig eine neue ID
 * (wie es bisher api.php beim ersten Abruf getan hat). Reihenfolge und Zeitstempel bleiben erhalten.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

final class TerminImporter
{
    public function __construct(private Db $db) {}

    /** @return 'imported'|'exists'|'expired'|'invalid' */
    public function importJson(string $id, string $json): string
    {
        if (!Support::validId($id)) return 'invalid';
        $p = json_decode($json, true);
        if (!\is_array($p) || !\is_string($p['blob'] ?? null) || !\is_string($p['adminHash'] ?? null)) return 'invalid';
        if (time() > (int) ($p['expiresAt'] ?? 0)) return 'expired';
        $polls = $this->db->t('polls'); $votes = $this->db->t('poll_votes');
        if ($this->db->one("SELECT id FROM $polls WHERE id = ?", [$id])) return 'exists';
        return $this->db->transaction(function () use ($id, $p, $polls, $votes) {
            $list = \is_array($p['votes'] ?? null) ? $p['votes'] : [];
            $seen = []; $rows = [];
            foreach ($list as $v) {
                // LEGACY NORMALIZATION: wie ensureVoteIds() in t/api.php bleiben auch defekte Einträge
                // erhalten (das Frontend markiert sie einzeln); nur der Inhalt fehlt dann.
                if (!\is_array($v)) $v = [];
                $blob = \is_string($v['blob'] ?? null) ? $v['blob'] : '';
                $vid = \is_string($v['id'] ?? null) ? $v['id'] : '';
                if (!Support::validId($vid) || isset($seen[$vid])) { do { $vid = Support::randomId(12); } while (isset($seen[$vid])); }
                $seen[$vid] = true;
                $rows[] = [$id, $vid, $blob, (int) ($v['ts'] ?? 0), isset($v['updatedAt']) ? (int) $v['updatedAt'] : null];
            }
            $this->db->exec("INSERT INTO $polls (id, data, admin_hash, closed, created_at, expires_at, votes_count, source) VALUES (?, ?, ?, ?, ?, ?, ?, 'import')",
                [$id, $p['blob'], $p['adminHash'], !empty($p['closed']) ? 1 : 0, (int) ($p['createdAt'] ?? time()), (int) $p['expiresAt'], \count($rows)]);
            foreach ($rows as $r) $this->db->exec("INSERT INTO $votes (poll_id, vote_id, data, ts, updated_at) VALUES (?, ?, ?, ?, ?)", $r);
            return 'imported';
        });
    }

    /**
     * Übernimmt eine einzelne Umfrage aus dem alten Ordner (falls vorhanden).
     * Nach erfolgreicher Übernahme wird die Datei in <ID>.json.imported umbenannt: Die alte
     * t/api.php findet sie dann nicht mehr, es gibt also nie zwei abweichende Kopien.
     * Die Datei bleibt als Sicherung erhalten.
     * @return 'imported'|'exists'|'expired'|'invalid'|'missing'
     */
    public function importFile(string $dir, string $id): string
    {
        if (!Support::validId($id) || $dir === '') return 'missing';
        $file = rtrim($dir, '/') . '/' . $id . '.json';
        if (!is_file($file)) return 'missing';
        $fh = @fopen($file, 'rb'); if (!$fh) return 'missing';
        try {
            flock($fh, LOCK_SH); // wie t/api.php: nicht während eines Schreibvorgangs lesen
            $json = (string) stream_get_contents($fh);
            flock($fh, LOCK_UN);
        } finally { fclose($fh); }
        try { $r = $this->importJson($id, $json); }
        catch (\Throwable) { $r = $this->db->one('SELECT id FROM ' . $this->db->t('polls') . ' WHERE id = ?', [$id]) ? 'exists' : 'invalid'; } // gleichzeitig übernommen
        if ($r === 'imported' || $r === 'exists') @rename($file, $file . '.imported');
        return $r;
    }

    /** Importiert alle <ID>.json eines Ordners. @return array<string,int> Zähler je Ergebnis */
    public function importDir(string $dir): array
    {
        $count = ['imported' => 0, 'exists' => 0, 'expired' => 0, 'invalid' => 0, 'missing' => 0];
        foreach (glob(rtrim($dir, '/') . '/*.json') ?: [] as $file) {
            $count[$this->importFile($dir, basename($file, '.json'))]++;
        }
        return $count;
    }

    /** Anzahl noch nicht übernommener Dateien im alten Ordner */
    public static function pending(string $dir): int
    {
        return $dir !== '' && is_dir($dir) ? \count(glob(rtrim($dir, '/') . '/*.json') ?: []) : 0;
    }
}
