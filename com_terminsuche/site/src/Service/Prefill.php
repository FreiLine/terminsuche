<?php
// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 FreiLine GmbH
/**
 * terminsuche – Texte der Werkzeugseiten serverseitig vorausfüllen (seit 2.59.4).
 *
 * Die Seiten Terminsuche und Umfrage tragen ihre Texte als leere Elemente mit Schlüssel
 * (<h1 data-i="h1"></h1>); das JavaScript füllt sie beim Laden. Dieser Dienst setzt denselben
 * Text der Seitensprache schon im HTML ein: sofort sichtbar (kein Aufblitzen leerer Seiten),
 * auch ohne JavaScript lesbar (Suchmaschinen, Vorschau) und bei FR/IT/EN spart die erste
 * Anzeige die Wörterbuch-Anfrage nicht ein, braucht sie aber nicht mehr zum Darstellen.
 *
 * BACKWARD COMPATIBILITY: Es werden nur LEERE Elemente bzw. fehlende Attribute ergänzt, alle Ausgaben
 * mit htmlspecialchars. Fehlt Wörterbuch oder Schlüssel, bleibt das Element unverändert; das JavaScript
 * setzt danach wie bisher denselben Text (textContent / placeholder / aria-label / title) erneut.
 * Die Wörterbücher: media/i18n/<werkzeug>.<sprache>.json (de/ch erzeugt aus dem JS mit tools/gen_i18n.js).
 */

declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Site\Service;

\defined('_JEXEC') or die;

final class Prefill
{
    /** Schlüssel, die das JavaScript je nach Anmeldung selbst setzt (kein falscher Zwischentext, z. B. «Anmelden» bei angemeldeten Personen). */
    private const SKIP = ['accLink'];

    /** @var array<string,array<string,string>> */
    private static array $cache = [];

    /** Wörterbuch eines Werkzeugs («termin», «survey») in einer Sprache; leer, wenn nicht lesbar. */
    public static function dict(string $tool, string $lang, string $dir): array
    {
        if (!\in_array($tool, ['termin', 'survey'], true) || !\in_array($lang, ['de', 'ch', 'fr', 'it', 'en'], true)) return [];
        $key = $tool . '.' . $lang;
        $ck  = $dir . '|' . $key;
        if (isset(self::$cache[$ck])) return self::$cache[$ck];
        $file = rtrim($dir, '/\\') . '/' . $key . '.json';
        $d = [];
        if (is_file($file) && ($raw = @file_get_contents($file)) !== false) {
            $j = json_decode($raw, true);
            if (\is_array($j)) foreach ($j as $k => $v) if (\is_string($k) && \is_string($v)) $d[$k] = $v;
        }
        return self::$cache[$ck] = $d;
    }

    /** Leere Elemente mit data-i / Attribute mit data-i-placeholder, -aria, -title ausfüllen. */
    public static function apply(string $html, array $dict): string
    {
        if ($dict === [] || strpos($html, 'data-i') === false) return $html;
        $e = static fn (string $s): string => htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');

        // 1. Text: <tag … data-i="key" …></tag> (nur leer)
        $out = preg_replace_callback(
            '~<([a-z][a-z0-9]*)(\s[^<>]*?\bdata-i="([A-Za-z0-9_]+)"[^<>]*)>(\s*)</\1>~',
            static function (array $m) use ($dict, $e): string {
                if (!isset($dict[$m[3]]) || $dict[$m[3]] === '' || \in_array($m[3], self::SKIP, true)) return $m[0];
                return '<' . $m[1] . $m[2] . '>' . $e($dict[$m[3]]) . '</' . $m[1] . '>';
            },
            $html
        );
        if ($out === null) return $html;

        // 2. Attribute: placeholder / aria-label / title, nur wenn noch nicht gesetzt
        foreach (['placeholder' => 'data-i-placeholder', 'aria-label' => 'data-i-aria', 'title' => 'data-i-title'] as $attr => $marker) {
            if (strpos($out, $marker . '=') === false) continue;
            $o2 = preg_replace_callback(
                '~<([a-z][a-z0-9]*)(\s[^<>]*?\b' . preg_quote($marker, '~') . '="([A-Za-z0-9_]+)"[^<>]*?)(/?)>~',
                static function (array $m) use ($dict, $e, $attr): string {
                    if (!isset($dict[$m[3]]) || $dict[$m[3]] === '' || preg_match('~\s' . preg_quote($attr, '~') . '=~', $m[2])) return $m[0];
                    return '<' . $m[1] . rtrim($m[2]) . ' ' . $attr . '="' . $e($dict[$m[3]]) . '"' . $m[4] . '>';
                },
                $out
            );
            if ($o2 !== null) $out = $o2;
        }
        return $out;
    }
}
