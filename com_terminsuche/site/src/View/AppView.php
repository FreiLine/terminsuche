<?php
/**
 * terminsuche – gemeinsame Grundlage der beiden Frontend-Ansichten.
 *
 * Bindet CSS und JavaScript aus media/com_terminsuche ein und übergibt der
 * Oberfläche einen JSON-Block mit Adressen, API-Endpunkt, Texten und Design.
 *
 * Eigenständige Darstellung: Die Oberflächen bringen ihr komplettes Layout mit.
 * Mit der Option «Eigenständige Seite» wird deshalb die Vorlage «system» im
 * Modus «component» verwendet – dadurch läuft die normale Joomla-Ausgabe
 * (inklusive Plugins und Cookie-Schutz) weiter, nur ohne Template-Rahmen.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Site\View;

\defined('_JEXEC') or die;

use FreiLine\Component\Terminsuche\Site\Service\AppConfig;
use FreiLine\Component\Terminsuche\Site\Service\Lang;
use Joomla\CMS\Factory;
use Joomla\CMS\MVC\View\HtmlView as BaseHtmlView;
use Joomla\CMS\Uri\Uri;

abstract class AppView extends BaseHtmlView
{
    /** 't' = Terminsuche, 'f' = Umfragen */
    protected string $app = 't';
    protected string $asset = 'com_terminsuche.termin';
    protected string $task = 'api.termin';
    protected string $defaultTitleKey = 'COM_TERMINSUCHE';

    /** Adressen für die Vorlage */
    public array $links = [];

    /** Fertiges JSON für den Block «tsu-config» */
    public string $configJson = '{}';

    /** Sprachmenü (seit 2.23.0) */
    public string $langMenu = '';

    /** Seit 2.72.0: Startmodus der Seite ('start' | 'create' | 'account'), damit die Vorlage die richtige Ansicht schon im HTML anzeigen kann */
    public string $mode = 'start';

    public function display($tpl = null): void
    {
        $app    = Factory::getApplication();
        $params = $app->getParams();
        $doc    = $this->getDocument();

        $mode = (string) $app->getInput()->getCmd('mode', (string) $params->get('mode', 'start'));
        if (!\in_array($mode, ['start', 'create', 'account'], true)) $mode = 'start';
        $this->mode = $mode;

        $lang = Lang::current();
        $this->links = AppConfig::links();

        $config = [
            'api'          => Uri::root(true) . '/index.php?option=com_terminsuche&task=' . $this->task . '&format=raw',
            'mode'         => $mode,
            // Seit 2.2.0: Umfragen-Konto liest Terminsuchen (Admin-Link hinzufügen) über die Termin-API
            // Seit 2.43.0: Konto-Anmeldung (acc_*) auch von der Terminsuche aus
            'apiForm'      => Uri::root(true) . '/index.php?option=com_terminsuche&task=api.form&format=raw',
            'apiTermin'    => Uri::root(true) . '/index.php?option=com_terminsuche&task=api.termin&format=raw',
            'pollLinkBase' => AppConfig::pollLinkBase(),
            'formLinkBase' => AppConfig::formLinkBase(),
            'routes'       => [
                'home'    => $this->links['home'],
                'termin'  => $this->links['termin'],
                'survey'  => $this->links['survey'],
                'account' => $this->links['account'],
            ],
            'texts'        => AppConfig::texts($this->app),
            'vars'         => AppConfig::vars(),
            // Seit 2.23.0: Sprachschicht (BACKWARD COMPATIBILITY: fehlt der Block, läuft die Oberfläche auf Deutsch wie bisher)
            'lang'         => $lang,
            'rootUrl'      => Uri::root(),
            'routesL'      => AppConfig::routesAll(),
            'domains'      => Lang::multi() ? array_map(static fn (string $h): string => 'https://' . $h, Lang::DOMAINS) : new \stdClass(), // seit 2.58.0: Sprache → Domain (leer = Präfix-Modell)
            'slugs'        => ['terminsuche' => Lang::SLUGS['terminsuche'], 'umfragen' => Lang::SLUGS['umfragen']],
            // Seit 2.27.0: Pro-Funktionen (Logo/Farbe). gate = nur mit aktiver Lizenz; Standard: für alle offen (Testphase)
            'pro'          => ['gate' => (int) AppConfig::params()->get('pro_gate', 1) === 1, 'api' => Uri::root(true) . '/index.php?option=com_terminsuche&task=api.license&format=raw'],
            'i18n'         => ['base' => Uri::root(true) . '/media/com_terminsuche/i18n/', 'v' => '2.145.0'],
        ];
        // Wörterbuch der aktuellen Sprache gleich mitliefern (FR/IT/EN); andere Sprachen lädt die Oberfläche bei Bedarf nach
        if (\in_array($lang, ['fr', 'it', 'en'], true)) {
            $file = JPATH_ROOT . '/media/com_terminsuche/i18n/' . ($this->app === 't' ? 'termin' : 'survey') . '.' . $lang . '.json';
            $dict = is_file($file) ? json_decode((string) file_get_contents($file), true) : null;
            if (\is_array($dict)) $config['dict'] = $dict;
        }

        $this->configJson = (string) json_encode(
            $config,
            JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT
        );

        // Titel der Seite (Menüeintrag hat Vorrang; in den übrigen Sprachen der übersetzte Titel)
        $title = trim((string) $params->get('page_title', ''));
        if ($title === '') $title = \Joomla\CMS\Language\Text::_($this->defaultTitleKey);
        if ($lang !== 'de') {
            $title = Lang::site($lang, $this->app === 't' ? 'titleTermin' : 'titleSurvey') ?: $title;
            $doc->setLanguage(Lang::HTML[$lang]);
        }
        // Seit 2.132.2: Kontoansicht über ?mode=account hat einen eigenen Titel (ein eigener Menüeintrag mit mode=account behält seinen Titel)
        if ($this->mode === 'account' && (string) $params->get('mode', 'start') !== 'account') {
            $title = Lang::site($lang, 'titleAccount') ?: $title;
        }
        $doc->setTitle($title);

        // Sprachmenü (Dropdown) für die Vorlage
        $tool = $this->app === 't' ? 'terminsuche' : 'umfragen';
        $urls = [];
        foreach (Lang::LANGS as $l) $urls[$l] = Lang::multi() ? Lang::abs('', $tool, $l) : Uri::root(true) . Lang::path($tool, $l, true); // 2.58.0: Mehrdomain = Adresse auf der Domain der Sprache
        $this->langMenu = Lang::dropdown($lang, $urls, Uri::root(true), true);

        // Datensparsam: keine Suchmaschinen-Indexierung der Werkzeugseiten mit Links
        $doc->setMetaData('referrer', 'no-referrer');

        $wam = $doc->getWebAssetManager();
        $wam->getRegistry()->addExtensionRegistryFile('com_terminsuche');
        // Seit 2.5.0: gemeinsame Effekte (Hintergrund, Einblenden, Tipp-Feedback) für alle Oberflächen
        $wam->useScript('com_terminsuche.theme'); // seit 2.85.3: gewählte Darstellung (Hell/Dunkel) vor dem ersten Zeichnen anwenden (kleines Skript im Kopf, ohne defer)
        $doc->setMetaData('color-scheme', 'light dark'); // seit 2.85.3: Browser-Standardfarben (Formulare, Scrollleisten) passen sich der Darstellung an
        $wam->useStyle('com_terminsuche.common')->useScript('com_terminsuche.common');
        $wam->useScript('com_terminsuche.tpl'); // seit 2.47.0: Standardvorlagen (Premium), vor den App-Skripten
        $wam->useScript('com_terminsuche.richtext'); // seit 2.122.0: formatierte Beschreibungen (fett, kursiv, unterstrichen, Farbe), vor den App-Skripten
        $wam->useScript('com_terminsuche.drafts'); // seit 2.99.0: Entwürfe (Terminsuche/Umfrage speichern und später weiterbearbeiten), vor den App-Skripten
        if ($this->app !== 't') $wam->useScript('com_terminsuche.maillist'); // seit 2.110.0: Verteiler-Abgleich (nur Umfragen), vor dem App-Skript
        if ($this->app !== 't') $wam->useScript('com_terminsuche.hdrimg'); // seit 2.111.0: Header-Bild (nur Umfragen), vor dem App-Skript
        $wam->useScript('com_terminsuche.tour'); // seit 2.114.0: Einführungen (Dashboard; seit 2.115.0 auch Terminsuche und Umfrage erstellen/auswerten), vor dem App-Skript
        $wam->useScript('com_terminsuche.tourdemo'); // seit 2.116.0: Beispielinhalte und Sperre für die Einführungen (nach den Standardvorlagen), vor dem App-Skript
        if ($this->app !== 't') $wam->useScript('com_terminsuche.withdraw'); // seit 2.136.0: 14-tägiges Widerrufsrecht (Konto-Seite), vor dem App-Skript
        if ($this->app !== 't') $wam->useScript('com_terminsuche.passkey'); // seit 2.133.0: Anmeldung mit Passkey ohne Passwort (Konto-Seite), vor dem App-Skript
        if ($this->app !== 't') $wam->useScript('com_terminsuche.mailverify'); // seit 2.144.0: E-Mail-Adresse mit Code oder Link bestätigen (Konto, Beitritt per Code), vor dem App-Skript
        $wam->useStyle($this->asset)->useScript($this->asset);
        $wam->useStyle('com_terminsuche.ui'); // seit 2.132.0: Design-System als letzte Stilebene (nach termin.css/survey.css)
        $wam->useScript('com_terminsuche.team'); // seit 2.33.0: «Im Team-Bereich speichern»
        $wam->useScript('com_terminsuche.org'); // seit 2.46.0: Organisation (Teams, Ordner)
        $wam->useScript('com_terminsuche.mfa'); // seit 2.57.0: Zwei-Faktor-Authentifizierung (Anmelde-Schritt, Verwaltung)

        // Seit 2.71.0 (Performance): die beiden Textschriften der Oberfläche früh laden. Sie werden sonst erst nach dem Laden und Auswerten des Stylesheets entdeckt.
        // Die Adresse entspricht exakt der in termin.css/survey.css (inkl. ?v=…), damit der Browser die vorgeladene Datei wiederverwendet. Reine Beschleunigung, kein Verhalten.
        foreach (['atkinson-400', 'atkinson-700'] as $font) {
            $doc->addHeadLink(Uri::root(true) . '/media/com_terminsuche/fonts/' . $font . '.woff2?v=2.48.1', 'preload', 'rel', ['as' => 'font', 'type' => 'font/woff2', 'crossorigin' => 'anonymous']);
        }

        // Design-Variablen zusätzlich als CSS, damit sie auch ohne JavaScript greifen
        $vars = AppConfig::vars();
        if ($vars) {
            $css = ':root{';
            foreach ($vars as $k => $v) $css .= $k . ':' . $v . ';';
            $doc->addStyleDeclaration($css . '}');
        }

        if ((int) AppConfig::params()->get('standalone', 1) === 1) {
            $app->setTemplate('system');
            $app->getInput()->set('tmpl', 'component');
            // MOBIL (seit 2.4.1): Das schlanke «system»-Template setzt kein Viewport-Meta-Tag.
            // Ohne diese Angabe rendern Smartphones die Seite 980 px breit und verkleinern sie –
            // das gesamte responsive Layout greift dann nicht. Nur in der eigenständigen
            // Darstellung setzen; Website-Templates wie Cassiopeia bringen es selbst mit.
            $doc->setMetaData('viewport', 'width=device-width, initial-scale=1');
        }

        parent::display($tpl);
    }
}
