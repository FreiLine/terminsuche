<?php
/**
 * Umrisssymbole (24×24, Strich) für Kacheln der Seiten «Premium» und «Premium-Funktionen» (seit 2.39.0).
 * Gleicher Stil wie die Symbole der Anwendung; reine Dekoration (aria-hidden), feste Pfade ohne Benutzereingaben.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Site\Service;

\defined('_JEXEC') or die;

final class PremiumIcons
{
    private const P = [
        'free'      => '<circle cx="12" cy="12" r="8.5"/><path d="M8 12.5l2.7 2.7L16.3 9"/>',
        'pro'       => '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z"/>',
        'team'      => '<circle cx="9" cy="9" r="3"/><path d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5"/><circle cx="17" cy="9.5" r="2.4"/><path d="M16.5 14.2c2.6-.2 4.5 1.6 4.5 4.3"/>',
        'org'       => '<path d="M4 20V8l8-4.5L20 8v12"/><path d="M2.5 20h19M9 20v-5h6v5M9 10h.01M15 10h.01"/>',
        'lock'      => '<rect x="5" y="10.5" width="14" height="9.5" rx="2.2"/><path d="M8 10.5V8a4 4 0 018 0v2.5M12 14.5v2"/>',
        'wallet'    => '<rect x="3" y="6" width="18" height="13" rx="2.6"/><path d="M3 10h18M16.5 14.5h.01"/>',
        'flag'      => '<path d="M6 21V4M6 5h11l-2 3.5 2 3.5H6"/>',
        'palette'   => '<path d="M12 3.5a8.5 8.5 0 100 17c1.3 0 1.8-1 1.3-2-.5-1 0-2 1.2-2H17a3.5 3.5 0 003.5-3.5C20.5 6.8 16.7 3.5 12 3.5z"/><path d="M8 11h.01M11 8h.01M15 9h.01"/>',
        'calendar'  => '<rect x="3.5" y="5" width="17" height="15.5" rx="2.4"/><path d="M3.5 10h17M8 3v4M16 3v4M9 15l2 2 4-4"/>',
        'copy'      => '<rect x="8.5" y="8.5" width="12" height="12" rx="2.4"/><path d="M15.5 8.5V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7.5a2 2 0 002 2h2.5"/>',
        'question'  => '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.6a2.5 2.5 0 114 2c-.9.6-1.6 1.1-1.6 2.1M12 16.8h.01"/>',
        'clip'      => '<path d="M19 11.5l-7 7a4.5 4.5 0 01-6.4-6.4l7.4-7.4a3 3 0 014.2 4.2l-7.4 7.4a1.5 1.5 0 01-2.1-2.1l6.7-6.7"/>',
        'clock'     => '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
        'shield'    => '<path d="M12 3.5l7 2.8v5.4c0 4.3-2.9 7.5-7 8.8-4.1-1.3-7-4.5-7-8.8V6.3z"/><path d="M9 12l2.2 2.2L15.2 10"/>',
        'heart'     => '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0112 7.3a4.3 4.3 0 017.5 2.5C19.5 15.4 12 20 12 20z"/>',
        'swiss'     => '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 7.5v9M7.5 12h9"/>',
    ];

    /** Rückgabe: fertiges <span class="pm-ico"><svg>…</svg></span>; unbekannter Name → leer */
    public static function svg(string $name): string
    {
        if (!isset(self::P[$name])) return '';
        return '<span class="pm-ico" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false">' . self::P[$name] . '</svg></span>';
    }
}
