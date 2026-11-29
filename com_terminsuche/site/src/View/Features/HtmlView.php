<?php
/**
 * terminsuche – Ansicht «Premium-Funktionen» (Frontend, seit 2.38.0).
 *
 * Reine Informationsseite: Nutzen der Premium-Funktionen, Hinweis auf das Premium-Konto (Lizenzschlüssel)
 * und eine Vergleichstabelle mit Haken (Gratis, Pro, Team, Organisation). Keine Skripte, keine Schlüssel.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Site\View\Features;

\defined('_JEXEC') or die;

use FreiLine\Component\Terminsuche\Site\Service\AppConfig;
use FreiLine\Component\Terminsuche\Site\Service\FeaturesTexts;
use FreiLine\Component\Terminsuche\Site\Service\Lang;
use Joomla\CMS\Factory;
use Joomla\CMS\Language\Text;
use Joomla\CMS\MVC\View\HtmlView as BaseHtmlView;

class HtmlView extends BaseHtmlView
{
    public array $t = [];
    public string $current = 'de';
    public array $links = [];

    public function display($tpl = null): void
    {
        $app = Factory::getApplication();
        $doc = $this->getDocument();
        $app->getLanguage()->load('com_terminsuche', JPATH_SITE, 'de-DE', true, true);

        $this->current = Lang::current();
        $this->t       = FeaturesTexts::T[$this->current] ?? FeaturesTexts::T['de'];
        $this->links   = AppConfig::links();

        $params = $app->getParams();
        $title  = trim((string) $params->get('page_title', ''));
        // 2.38.2: Der Menütitel ist deutsch (ein Menüeintrag für alle Sprachen) – in fr/it/en/ch daher den übersetzten Titel verwenden.
        if ($this->current !== 'de') $title = (string) ($this->t['badge'] ?? $title);
        if ($title === '') {
            $title = Text::_('COM_TERMINSUCHE_VIEW_FEATURES_TITLE');
            if ($title === 'COM_TERMINSUCHE_VIEW_FEATURES_TITLE') $title = 'Premium-Funktionen';
            $title = (string) ($this->t['h1'] ?? $title);
        }
        if ($this->current !== 'de') $doc->setLanguage(Lang::HTML[$this->current]);
        $doc->setTitle($title);
        $doc->setDescription((string) ($this->t['meta'] ?? $this->t['lede'] ?? '')); // 2.59.4: optional kürzere Meta-Beschreibung (≤ 155 Zeichen), sonst Einleitung

        $wam = $doc->getWebAssetManager();
        $wam->getRegistry()->addExtensionRegistryFile('com_terminsuche');
        $wam->useScript('com_terminsuche.theme'); // seit 2.85.3: gewählte Darstellung (Hell/Dunkel) früh anwenden
        $wam->useStyle('com_terminsuche.premium');
        $wam->useStyle('com_terminsuche.ui'); // seit 2.132.0: Design-System als letzte Stilebene

        $vars = AppConfig::vars();
        if ($vars) {
            $css = '.tsu-premium{';
            foreach ($vars as $k => $v) $css .= $k . ':' . $v . ';';
            $doc->addStyleDeclaration($css . '}');
        }

        parent::display($tpl);
    }
}
