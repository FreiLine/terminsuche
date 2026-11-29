<?php
/**
 * terminsuche – Speicher-Wächter (seit 2.55.0): misst Umfragedaten, Datenbank, Webspace und Datenträger und warnt per Mail,
 * bevor der Platz knapp wird. Nur Zahlen und Grössen – es werden keine Inhalte gelesen (alles ist ohnehin verschlüsselt).
 *
 * Auslöser: Cron-Aufruf (index.php?option=com_terminsuche&task=api.monitor&format=raw&key=…), Aufruf des Dashboards im Backend
 * (gedrosselt) und die Schaltfläche «Jetzt prüfen». Mails nur bei Verschlechterung oder als Erinnerung (Warnung: alle 7 Tage,
 * kritisch: täglich), nie bei jedem Lauf.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

class Monitor
{
    public const STATE_KEY = 'monitor_state';
    private const MB = 1048576;

    /**
     * @param array $cfg enabled, email, siteName, dashUrl, dataLimitMb, dbQuotaMb, webQuotaMb, webOtherMb, warnPct, critPct, diskMinFreePct, intervalH
     */
    public function __construct(private Db $db, private array $cfg, private ?Mailer $mailer, private string $root, private ?\Closure $now = null) {}

    private function now(): int { return $this->now ? (int) ($this->now)() : time(); }

    /* ------------------------------------------------------------------ Messen */

    /** Grösse eines Verzeichnisbaums in Bytes; Symlinks werden nicht verfolgt. @return array{0:int,1:bool} Bytes und «unvollständig» (Zeitlimit) */
    public static function dirSize(string $dir, int $maxSeconds = 20): array
    {
        $total = 0; $partial = false; $t0 = microtime(true);
        if (!is_dir($dir)) return [0, false];
        try {
            $it = new \RecursiveIteratorIterator(
                new \RecursiveDirectoryIterator($dir, \FilesystemIterator::SKIP_DOTS),
                \RecursiveIteratorIterator::LEAVES_ONLY,
                \RecursiveIteratorIterator::CATCH_GET_CHILD
            );
            $i = 0;
            foreach ($it as $f) {
                if ($f->isLink()) continue;
                if ($f->isFile()) $total += (int) $f->getSize();
                if ((++$i & 1023) === 0 && microtime(true) - $t0 > $maxSeconds) { $partial = true; break; }
            }
        } catch (\Throwable) { $partial = true; }
        return [$total, $partial];
    }

    /** @return array{dataBytes:?int,dbBytes:?int,webBytes:?int,webPartial:bool,diskFree:?int,diskTotal:?int} */
    public function measure(bool $withWeb = true): array
    {
        $m = ['dataBytes' => null, 'formBytes' => null, 'dbBytes' => null, 'webBytes' => null, 'webPartial' => false, 'diskFree' => null, 'diskTotal' => null];
        try {
            $r = $this->db->one('SELECT COALESCE(SUM(data_length + index_length), 0) AS n FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name IN (?, ?)', [$this->db->t('polls'), $this->db->t('poll_votes')]);
            if ($r) $m['dataBytes'] = (int) $r['n'];
            // Seit 2.100.0 (additiv): Formulare, Antworten und Konten – eigene Speichergrenze in FormApi (gleicher Grenzwert, getrennt gemessen)
            $r = $this->db->one('SELECT COALESCE(SUM(data_length + index_length), 0) AS n FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name IN (?, ?, ?)', [$this->db->t('forms'), $this->db->t('form_responses'), $this->db->t('accounts')]);
            if ($r) $m['formBytes'] = (int) $r['n'];
            $r = $this->db->one('SELECT COALESCE(SUM(data_length + index_length), 0) AS n FROM information_schema.tables WHERE table_schema = DATABASE()');
            if ($r) $m['dbBytes'] = (int) $r['n'];
        } catch (\Throwable) { /* information_schema nicht verfügbar */ }
        if ($withWeb && $this->cfg['webQuotaMb'] > 0) { [$m['webBytes'], $m['webPartial']] = self::dirSize($this->root); }
        if (\function_exists('disk_free_space') && \function_exists('disk_total_space') && is_dir($this->root)) {
            $f = @disk_free_space($this->root); $t = @disk_total_space($this->root);
            if ($f !== false && $t !== false && $t > 0) { $m['diskFree'] = (int) $f; $m['diskTotal'] = (int) $t; }
        }
        return $m;
    }

    /* ------------------------------------------------------------------ Bewerten */

    public static function level(float $pct, int $warn, int $crit): int { return $pct >= $crit ? 2 : ($pct >= $warn ? 1 : 0); }

    /** @return list<array{key:string,label:string,used:int,limit:int,pct:float,level:int,note:string}> */
    public function evaluate(array $m): array
    {
        $warn = max(1, min(99, (int) $this->cfg['warnPct'])); $crit = max($warn + 1, min(100, (int) $this->cfg['critPct']));
        $out = [];
        $add = function (string $key, string $label, ?int $used, int $limitBytes, string $note = '') use (&$out, $warn, $crit) {
            if ($used === null || $limitBytes <= 0) return;
            $pct = round($used * 100 / $limitBytes, 1);
            $out[] = ['key' => $key, 'label' => $label, 'used' => $used, 'limit' => $limitBytes, 'pct' => $pct, 'level' => self::level($pct, $warn, $crit), 'note' => $note];
        };
        $add('data', 'Umfragedaten (Speichergrenze der Komponente)', $m['dataBytes'], (int) $this->cfg['dataLimitMb'] * self::MB, 'Bei Erreichen werden keine neuen Umfragen/Antworten mehr angenommen.');
        $add('forms', 'Formulare und Konten (Speichergrenze der Komponente)', $m['formBytes'] ?? null, (int) $this->cfg['dataLimitMb'] * self::MB, 'Bei Erreichen werden keine neuen Formulare/Konten mehr angelegt; Antworten bleiben möglich.');
        $add('db', 'Datenbank gesamt', $m['dbBytes'], (int) $this->cfg['dbQuotaMb'] * self::MB);
        if ($m['webBytes'] !== null) $add('web', 'Webspace (diese Joomla-Installation)', $m['webBytes'] + (int) $this->cfg['webOtherMb'] * self::MB, (int) $this->cfg['webQuotaMb'] * self::MB, $m['webPartial'] ? 'Messung unvollständig (Zeitlimit) – Wert ist eine Untergrenze.' : '');
        $min = (int) $this->cfg['diskMinFreePct'];
        if ($min > 0 && $m['diskTotal'] !== null) {
            $freePct = $m['diskFree'] * 100 / $m['diskTotal']; $used = (int) ($m['diskTotal'] - $m['diskFree']);
            $level = $freePct < $min ? 2 : ($freePct < 2 * $min ? 1 : 0);
            $out[] = ['key' => 'disk', 'label' => 'Datenträger des Servers (frei: ' . self::fmt((int) $m['diskFree']) . ')', 'used' => $used, 'limit' => (int) $m['diskTotal'], 'pct' => round(100 - $freePct, 1), 'level' => $level, 'note' => 'Bei geteiltem Hosting kann dieser Wert auch andere Kunden betreffen.'];
        }
        return $out;
    }

    public static function fmt(int $b): string
    {
        if ($b >= 1073741824) return number_format($b / 1073741824, 2, '.', "'") . ' GB';
        if ($b >= self::MB) return number_format($b / self::MB, 1, '.', "'") . ' MB';
        return number_format($b / 1024, 0, '.', "'") . ' KB';
    }

    /* ------------------------------------------------------------------ Lauf und Mail */

    private function state(): array
    {
        try { $r = $this->db->one('SELECT v FROM ' . $this->db->t('meta') . ' WHERE k = ?', [self::STATE_KEY]); } catch (\Throwable) { return []; }
        $s = $r ? json_decode((string) $r['v'], true) : null;
        return \is_array($s) ? $s : [];
    }
    private function saveState(array $s): void
    {
        $v = (string) json_encode($s, JSON_UNESCAPED_SLASHES); $t = $this->db->t('meta');
        if ($this->db->one("SELECT k FROM $t WHERE k = ?", [self::STATE_KEY])) $this->db->exec("UPDATE $t SET v = ? WHERE k = ?", [$v, self::STATE_KEY]);
        else { try { $this->db->exec("INSERT INTO $t (k, v) VALUES (?, ?)", [self::STATE_KEY, $v]); } catch (\Throwable) { $this->db->exec("UPDATE $t SET v = ? WHERE k = ?", [$v, self::STATE_KEY]); } }
    }
    /** Letzter Lauf (für das Dashboard): ['at'=>int,'items'=>[…],'mailAt'=>int,'mailOk'=>bool] oder []. */
    public function last(): array { return $this->state()['last'] ?? []; }

    /**
     * Misst, bewertet und mailt bei Bedarf. $force: Drosselung ignorieren (Cron-Aufruf, Schaltfläche).
     * @return array{ran:bool,items:array,level:int,mailed:bool,reason:string}
     */
    public function run(bool $force = false): array
    {
        $now = $this->now();
        if (empty($this->cfg['enabled'])) return ['ran' => false, 'items' => [], 'level' => 0, 'mailed' => false, 'reason' => 'off'];
        $s = $this->state(); $every = max(1, (int) $this->cfg['intervalH']) * 3600;
        if (!$force && $now - (int) ($s['at'] ?? 0) < $every) return ['ran' => false, 'items' => $s['last']['items'] ?? [], 'level' => (int) ($s['last']['level'] ?? 0), 'mailed' => false, 'reason' => 'throttled'];
        $s['at'] = $now; $this->saveState($s); // zuerst markieren: parallele Aufrufe messen nicht doppelt
        $items = $this->evaluate($this->measure());
        $level = 0; foreach ($items as $i) $level = max($level, $i['level']);
        $sent = \is_array($s['sent'] ?? null) ? $s['sent'] : []; $due = [];
        foreach ($items as $i) {
            $k = $i['key'];
            if ($i['level'] === 0) { unset($sent[$k]); continue; }
            $prev = $sent[$k] ?? null;
            $age = $prev ? $now - (int) $prev['at'] : PHP_INT_MAX;
            if (!$prev || $i['level'] > (int) $prev['lvl'] || $age > ($i['level'] === 2 ? 86400 : 7 * 86400)) $due[] = $i;
        }
        $mailed = false;
        if ($due) {
            $mailed = $this->mail($items, $due, false);
            if ($mailed) foreach ($due as $i) $sent[$i['key']] = ['lvl' => $i['level'], 'at' => $now];
        }
        $s['sent'] = $sent;
        $s['last'] = ['at' => $now, 'items' => $items, 'level' => $level, 'mailAt' => $mailed ? $now : (int) ($s['last']['mailAt'] ?? 0), 'mailOk' => $due ? $mailed : (bool) ($s['last']['mailOk'] ?? true)];
        $this->saveState($s);
        return ['ran' => true, 'items' => $items, 'level' => $level, 'mailed' => $mailed, 'reason' => ''];
    }

    /** Testmail mit dem aktuellen Stand (unabhängig von Schwellen). */
    public function sendTest(): bool
    {
        $items = $this->evaluate($this->measure());
        return $this->mail($items, $items, true);
    }

    private function mail(array $all, array $due, bool $test): bool
    {
        $to = trim((string) $this->cfg['email']);
        if ($to === '' || !$this->mailer || !FormApi::validEmail($to)) return false;
        $site = (string) ($this->cfg['siteName'] ?: 'terminsuche.ch'); $worst = null;
        foreach ($due as $i) if (!$worst || $i['level'] > $worst['level'] || ($i['level'] === $worst['level'] && $i['pct'] > $worst['pct'])) $worst = $i;
        $tag = $test ? 'Testmail' : ($worst && $worst['level'] === 2 ? 'KRITISCH' : 'Warnung');
        $subject = '[' . $site . '] Speicher: ' . $tag . ($worst ? ' – ' . $worst['pct'] . ' % (' . strtok($worst['label'], ' (') . ')' : '');
        $lines = [];
        foreach ($all as $i) {
            $mark = $i['level'] === 2 ? '!! KRITISCH' : ($i['level'] === 1 ? '!  Warnung' : '   ok');
            $lines[] = sprintf('%s  %s: %s von %s (%s %%)%s', $mark, $i['label'], self::fmt($i['used']), self::fmt($i['limit']), $i['pct'], $i['note'] !== '' ? "\n              " . $i['note'] : '');
        }
        if (!$lines) $lines[] = 'Keine Messwerte verfügbar. Prüfe in den Komponenten-Optionen (Speicher-Wächter) die Grenzen und ob die Datenbank information_schema bereitstellt.';
        $body = ($test ? "Dies ist eine Testmail des Speicher-Wächters.\n\n" : "Der Speicherplatz von $site wird knapp.\n\n") . implode("\n", $lines)
            . "\n\nWas du tun kannst:\n- Im Backend (Komponente terminsuche → Dashboard) abgelaufene Umfragen löschen («Bereinigen»).\n- Aufbewahrungsdauer prüfen oder Hosting-Kontingent erhöhen.\n- Komponenten-Option «Speichergrenze Umfragedaten» nur bewusst anheben: Sie schützt den Server vor Überlauf.\n"
            . ($this->cfg['dashUrl'] ? "\nDashboard: " . $this->cfg['dashUrl'] . "\n" : '')
            . "\nMails gibt es nur bei Verschlechterung oder als Erinnerung (Warnung alle 7 Tage, kritisch täglich).\n";
        return MailHtml::send($this->mailer, $to, $subject, $body, 'de', 'monitor');
    }

    /** Konfiguration aus den Komponenten-Optionen (Registry-ähnliches Objekt mit get()). */
    public static function config(object $params, string $siteName, string $dashUrl): array
    {
        return [
            'enabled' => (bool) $params->get('monitor_enabled', 1), 'email' => (string) $params->get('monitor_email', ''), 'siteName' => $siteName, 'dashUrl' => $dashUrl,
            'dataLimitMb' => (int) $params->get('max_storage_mb', 3072), 'dbQuotaMb' => (int) $params->get('monitor_db_quota_mb', 0),
            'webQuotaMb' => (int) $params->get('monitor_web_quota_mb', 0), 'webOtherMb' => (int) $params->get('monitor_web_other_mb', 0),
            'warnPct' => (int) $params->get('monitor_warn_pct', 80), 'critPct' => (int) $params->get('monitor_crit_pct', 92),
            'diskMinFreePct' => (int) $params->get('monitor_disk_min_free_pct', 5), 'intervalH' => (int) $params->get('monitor_interval_h', 6),
        ];
    }
}
