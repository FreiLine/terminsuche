<?php
/**
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

/** Orte der alten Dateiablage (Einstellungen, relativ zum Joomla-Hauptordner oder absolut auf demselben Hosting). */
final class Legacy
{
    private static function path(\Joomla\Registry\Registry $params, string $key, string $default): string
    {
        $raw = trim((string) $params->get($key, $default));
        if ($raw === '' || str_contains($raw, '..')) return '';
        // UMZUG (1.3.1): Absoluter Pfad auf demselben Hosting, z. B. der Datenordner der bisherigen
        // terminsuche.ch-Installation. Gilt nur, wenn der Ordner existiert – sonst wie bisher relativ
        // (BACKWARD COMPATIBILITY: bestehende Werte wie «t/data» oder «/t/data» verhalten sich unverändert).
        if ($raw[0] === '/') {
            $abs = rtrim($raw, '/');
            if ($abs !== '' && is_dir($abs)) return $abs;
        }
        $d = trim($raw, " /\\");
        if ($d === '') return '';
        return JPATH_ROOT . '/' . $d;
    }
    /** Terminsuche: <Joomla>/t/data */
    public static function dir(\Joomla\Registry\Registry $params): string { return self::path($params, 'legacy_dir', 't/data'); }
    /** Umfragen: <Joomla>/f/data (enthält auch den Server-Salt .salt der Konten) */
    public static function formDir(\Joomla\Registry\Registry $params): string { return self::path($params, 'legacy_form_dir', 'f/data'); }
    /** Konten: Geschwisterordner «accounts» der Umfragen-Ablage */
    public static function accDir(\Joomla\Registry\Registry $params): string { $f = self::formDir($params); return $f === '' ? '' : \dirname($f) . '/accounts'; }
}
