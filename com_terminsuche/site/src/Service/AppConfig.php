<?php
/**
 * terminsuche – gemeinsame Konfiguration der beiden Oberflächen.
 *
 * Liefert Texte (Sprachdatei + Overrides), Design-Variablen und Adressen.
 * BACKWARD COMPATIBILITY: Fehlt etwas, bleiben die in den Oberflächen
 * eingebauten Vorgaben gültig – die Anwendung läuft auch ohne Joomla-Werte.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Site\Service;

\defined('_JEXEC') or die;

use Joomla\CMS\Component\ComponentHelper;
use Joomla\CMS\Factory;
use Joomla\CMS\Router\Route;
use Joomla\CMS\Uri\Uri;
use Joomla\Registry\Registry;

final class AppConfig
{
    /** Farb-Einstellung → CSS-Variable der Oberflächen */
    public const COLORS = [
        'color_accent' => '--accent', 'color_accent2' => '--accent-2', 'color_accent3' => '--accent-3',
        'color_ink' => '--ink', 'color_ink_soft' => '--ink-soft', 'color_paper' => '--paper', 'color_line' => '--line',
    ];

    /** Nur selbst gehostete, freie Schriften oder Systemschriften */
    public const FONTS = [
        'atkinson' => "'Atkinson Hyperlegible','Gill Sans',Seravek,Verdana,sans-serif",
        'system'   => "system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif",
    ];

    public static function params(): Registry
    {
        return ComponentHelper::getParams('com_terminsuche');
    }

    /**
     * Texte beider Sprachen (Deutsch, Schweizerdeutsch) für eine Oberfläche.
     *
     * @param string $app  't' (Terminsuche) oder 'f' (Umfragen)
     */
    public static function texts(string $app): array
    {
        if (!isset(AppTexts::KEYS[$app])) return [];

        $lang = Factory::getApplication()->getLanguage();
        $lang->load('com_terminsuche', JPATH_SITE, 'de-DE', true, true);

        $texts = ['de' => [], 'ch' => []];
        foreach (['de', 'ch'] as $lg) {
            foreach (AppTexts::KEYS[$app] as $key) {
                $const = 'COM_TERMINSUCHE_' . strtoupper($app) . '_' . strtoupper($lg) . '_' . strtoupper($key);
                if ($lang->hasKey($const)) $texts[$lg][$key] = $lang->_($const);
            }
        }

        return $texts;
    }

    /** Design-Variablen aus den Komponenten-Optionen (leer = eingebauter Wert). */
    public static function vars(): array
    {
        $p    = self::params();
        $vars = [];

        foreach (self::COLORS as $opt => $var) {
            $c = trim((string) $p->get($opt, ''));
            if (preg_match('/\A#[0-9a-fA-F]{6}\z/D', $c) === 1) $vars[$var] = $c;
        }

        $font = (string) $p->get('font_body', 'atkinson');
        if ($font !== 'atkinson' && isset(self::FONTS[$font])) $vars['--body'] = self::FONTS[$font];

        return $vars;
    }

    /**
     * Adressen der Seiten. Gibt es Menüeinträge, entstehen daraus saubere Adressen;
     * sonst greifen die Standard-Adressen der Komponente.
     */
    public static function links(bool $forDefault = false): array
    {
        $p    = self::params();
        $root = Uri::root(true) . '/';

        $imprint = trim((string) $p->get('link_imprint', ''));
        $privacy = trim((string) $p->get('link_privacy', ''));

        // seit 2.21.0: optionale Fusszeilen-Links (leer = nicht anzeigen)
        $faq      = trim((string) $p->get('link_faq', ''));
        $feedback = trim((string) $p->get('link_feedback', ''));

        $links = [
            'home'    => $root,
            'termin'  => self::routeView('termin'),
            'survey'  => self::routeView('survey'),
            'account' => self::routeView('survey', ['mode' => 'account']),
            'premium' => $root . 'preise', // seit 2.50.0: Kurzadresse /preise (zuvor routeView('premium') = /component/terminsuche/premium)
            'features' => self::routeView('features'), // seit 2.38.0
            'imprint' => $imprint !== '' ? $imprint : $root . 'impressum',
            'privacy' => $privacy !== '' ? $privacy : $root . 'datenschutz',
            // seit 2.124.0: AGB (nur Deutsch). Mehrdomain = immer die deutsche Seite auf terminsuche.ch (absolut, wird unten nicht übersetzt).
            'terms'   => Lang::multi() ? Lang::origin('de') . '/agb' : $root . 'agb',
            'premiumClub' => $root . 'preise-vereine', // seit 2.50.1
            'pageFeatures' => $root . 'funktionen', // seit 2.51.0: Seiten des Page Builders für die einheitliche Fusszeile
            'pageGuide'    => $root . 'anleitung',
            'faq'      => self::safeLink($faq),
            'feedback' => self::safeLink($feedback),
        ];

        // Seit 2.23.0: In den Sprachen FR/IT/EN/CH führen alle Adressen auf die Seite derselben Sprache.
        $lang = Lang::current();
        if ($lang !== 'de' && !$forDefault) {
            $base = Uri::root(true);
            $pre = Lang::multi() ? '' : '/' . $lang; // seit 2.58.0: Mehrdomain = kein Sprachpräfix, die Domain ist die Sprache
            $links['home']    = $base . $pre . '/';
            $links['termin']  = $base . Lang::path('terminsuche', $lang);
            $links['survey']  = $base . Lang::path('umfragen', $lang);
            $links['account'] = $links['survey'] . '?mode=account';
            $links['premium'] = $base . Lang::path('preise', $lang); // seit 2.50.0
            $links['premiumClub'] = $base . Lang::path('preise-vereine', $lang); // seit 2.50.1
            $links['pageFeatures'] = $base . Lang::path('funktionen', $lang); // seit 2.51.0
            $links['pageGuide']    = $base . Lang::path('anleitung', $lang);
            // Seit 2.52.0: übersetzte Adresse der Premium-Funktionen (/fr/fonctions-premium …); andere Adressen wie bisher mit Sprachpräfix
            $fr = substr($links['features'], \strlen($base));
            $ft = Lang::translatePath($fr, $lang);
            $links['features'] = $base . ($ft !== $fr ? $ft : $pre . $fr);
            foreach (['imprint', 'privacy', 'faq', 'feedback'] as $k) {
                $u = $links[$k];
                if ($u === '' || $u[0] !== '/') continue;
                $r = $base !== '' && strpos($u, $base . '/') === 0 ? substr($u, \strlen($base)) : $u;
                // HTML-maskierte Adressen (&amp;) bleiben dabei unverändert
                $links[$k] = $base . Lang::translatePath($r, $lang);
            }
        }

        return $links;
    }

    /**
     * Seit 2.23.0: Adressen der vier Hauptseiten für jede Sprache (für das Umschalten ohne Neuladen).
     * Deutsch ohne Präfix, die übrigen mit /<sprache>.
     */
    public static function routesAll(): array
    {
        $base = Uri::root(true);
        $de   = self::links(true);
        $out  = ['de' => [
            'home' => $de['home'], 'termin' => $de['termin'], 'survey' => $de['survey'], 'account' => $de['account'],
        ]];
        foreach (['ch', 'fr', 'it', 'en'] as $l) {
            // seit 2.58.0: Mehrdomain = absolute Adressen auf der Domain der Sprache (die Skripte wechseln dann die Domain, statt nur die Anzeige)
            $o = Lang::multi() ? Lang::origin($l) : '';
            $b = Lang::multi() ? '' : $base;
            $survey = $o . $b . Lang::path('umfragen', $l);
            $out[$l] = [
                'home' => $o . $b . (Lang::multi() ? '/' : '/' . $l . '/'), 'termin' => $o . $b . Lang::path('terminsuche', $l),
                'survey' => $survey, 'account' => $survey . '?mode=account',
            ];
        }
        if (Lang::multi()) {
            // die deutsche Sprache hat ebenfalls eine eigene Domain
            foreach (['home', 'termin', 'survey', 'account'] as $k) $out['de'][$k] = Lang::origin('de') . $out['de'][$k];
        }
        return $out;
    }


    /** Nur relative oder https-Adressen zulassen (sonst leer). */
    private static function safeLink(string $u): string
    {
        if ($u === '') {
            return '';
        }

        if ($u[0] === '/' && substr($u, 0, 2) !== '//') {
            return htmlspecialchars($u, ENT_QUOTES, 'UTF-8');
        }

        return preg_match('#^https://#i', $u) ? htmlspecialchars($u, ENT_QUOTES, 'UTF-8') : '';
    }

    /**
     * Adresse einer eigenen Ansicht.
     *
     * Seit 2.1.0 hat die Komponente einen eigenen Site-Router (Site\Service\Router),
     * der Menüpunkte selbst auflöst. Die explizite Itemid-Suche bleibt trotzdem:
     * Sie ist für den Router harmlos und schützt den Fall ohne passenden
     * Menüpunkt vor der allgemeinen Komponenten-Adresse.
     */
    private static function routeView(string $view, array $extra = []): string
    {
        $itemId = self::menuItemId($view);

        if ($itemId > 0) {
            // Gibt es einen Menüpunkt, wird ausschliesslich über ihn adressiert.
            // Nur so lässt Joomla ohne eigenen Router die Variablen `option` und
            // `view` weg und liefert die Adresse des Menüpunkts (/umfragen)
            // statt /umfragen?view=survey.
            $url = 'index.php?Itemid=' . $itemId;
        } else {
            $url = 'index.php?option=com_terminsuche&view=' . $view;
        }

        foreach ($extra as $key => $value) {
            $url .= '&' . $key . '=' . $value;
        }

        return Route::_($url, false);
    }

    /**
     * Itemid des Menüpunkts, der auf die gewünschte Ansicht zeigt (0 = keiner).
     */
    private static function menuItemId(string $view): int
    {
        static $cache = [];

        if (isset($cache[$view])) {
            return $cache[$view];
        }

        $cache[$view] = 0;

        try {
            $menu = Factory::getApplication()->getMenu();
        } catch (\Throwable $e) {
            return 0;
        }

        if (!$menu) {
            return 0;
        }

        // Ist der aktive Menüpunkt bereits der richtige, hat er Vorrang.
        $active = $menu->getActive();

        if ($active && ($active->query['option'] ?? '') === 'com_terminsuche'
            && ($active->query['view'] ?? '') === $view) {
            return $cache[$view] = (int) $active->id;
        }

        foreach ((array) $menu->getItems('component', 'com_terminsuche') as $item) {
            if (($item->query['view'] ?? '') === $view) {
                return $cache[$view] = (int) $item->id;
            }
        }

        return 0;
    }

    /**
     * Basis für Teilnehmerlinks der Terminsuche.
     * BACKWARD COMPATIBILITY: Standard bleibt https://<domain>/?p=<ID>#<Schlüssel>,
     * damit alle bisher verschickten Links unverändert gültig sind.
     */
    public static function pollLinkBase(): string
    {
        // Seit 2.23.0: In FR/IT/EN/CH angelegte Umfragen tragen den Sprachpräfix (/fr/?p=…), damit die
        // Teilnehmenden dieselbe Sprache sehen. Deutsch bleibt ohne Präfix (wie bisher).
        $lang = Lang::current();
        // seit 2.58.0: Mehrdomain = kein Präfix; der Link zeigt auf die Domain der Sprache, in der die Umfrage angelegt wird
        return Uri::root() . ((Lang::multi() || $lang === 'de') ? '' : $lang . '/');
    }

    /**
     * Basis für Umfrage-Links.
     * BACKWARD COMPATIBILITY: Standard bleibt https://<domain>/u/<ID>#<Schlüssel>,
     * wie ihn die bisherige Anwendung erzeugt hat. Das Systemplugin übersetzt
     * /u/<ID> nach ?s=<ID>; beide Schreibweisen funktionieren.
     */
    public static function formLinkBase(): string
    {
        return self::pollLinkBase() . 'u/';
    }
}
