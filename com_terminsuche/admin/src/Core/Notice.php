<?php
/**
 * terminsuche – Wartungshinweis (seit 2.135.0).
 *
 * Gespeichert wird nur ein Ablaufzeitpunkt in der Tabelle «meta» (Schlüssel «maint_notice»), kein Text,
 * keine Personendaten. Der Hinweis erlischt von selbst, sobald der Zeitpunkt vorbei ist (kein Cron nötig).
 * Die Texte stehen fest in common.js (alle 5 Sprachen) – das Backend kann keinen HTML-/Freitext einschleusen.
 *
 * BACKWARD COMPATIBILITY: rein additiv. Die Tabelle «meta» gibt es seit 1.x; fehlt der Eintrag, ist der Hinweis aus.
 * Kein Schema-Update, keine Berührung von Umfragen, Antworten, Konten oder Links.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or die;

final class Notice
{
    public const KEY = 'maint_notice';
    /** Höchstdauer in Minuten (24 Stunden). Längere Wartungen bewusst neu setzen. */
    public const MAX_MIN = 1440;

    public function __construct(private Db $db, private ?\Closure $now = null) {}

    private function now(): int { return $this->now ? (int) ($this->now)() : time(); }

    /** @return int Ablaufzeitpunkt (Unix-Sekunden) oder 0 = aus. Fehler beim Lesen gelten als «aus». */
    public function until(): int
    {
        try { $r = $this->db->one('SELECT v FROM ' . $this->db->t('meta') . ' WHERE k = ?', [self::KEY]); } catch (\Throwable) { return 0; }
        $s = $r ? json_decode((string) $r['v'], true) : null;
        $u = \is_array($s) ? (int) ($s['until'] ?? 0) : 0;
        return $u > $this->now() ? $u : 0;
    }

    /** Öffentlicher Zustand für die API: nur aktiv/Ablauf/Serverzeit (für die Uhrzeit-Korrektur im Browser). */
    public function publicState(): array
    {
        $u = $this->until();
        return $u > 0 ? ['active' => true, 'until' => $u, 'now' => $this->now()] : ['active' => false, 'now' => $this->now()];
    }

    /** Einschalten bzw. neu setzen für $minutes ab jetzt (1 … MAX_MIN). @return int neuer Ablaufzeitpunkt */
    public function start(int $minutes): int
    {
        $minutes = max(1, min(self::MAX_MIN, $minutes));
        $u = $this->now() + $minutes * 60;
        $this->save(['until' => $u, 'set' => $this->now()]);
        return $u;
    }

    /** Sofort beenden. */
    public function stop(): void
    {
        $this->save(['until' => 0, 'set' => $this->now()]);
    }

    private function save(array $s): void
    {
        $v = (string) json_encode($s, JSON_UNESCAPED_SLASHES); $t = $this->db->t('meta');
        if ($this->db->one("SELECT k FROM $t WHERE k = ?", [self::KEY])) $this->db->exec("UPDATE $t SET v = ? WHERE k = ?", [$v, self::KEY]);
        else { try { $this->db->exec("INSERT INTO $t (k, v) VALUES (?, ?)", [self::KEY, $v]); } catch (\Throwable) { $this->db->exec("UPDATE $t SET v = ? WHERE k = ?", [$v, self::KEY]); } }
    }
}
