<?php
/**
 * terminsuche – Start-Baustein der Tools:
 *   index.php?option=com_terminsuche&task=assets.boot&app=t|f&format=raw
 * Liefert ein kleines JavaScript mit
 *   - den Texten aus Joomla (Sprachdatei + Overrides, Deutsch und Schweizerdeutsch) und
 *   - den Design-Einstellungen der Komponente (Farben, Schrift) als CSS-Variablen.
 * BACKWARD COMPATIBILITY: Die Tools enthalten weiterhin alle Texte und Farben selbst.
 * Fehlt dieser Baustein oder schlägt er fehl, sieht alles aus wie bisher.
 * DATENSCHUTZ: keine Cookies (Set-Cookie wird entfernt), keine personenbezogenen Daten.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Site\Controller;

\defined('_JEXEC') or die;

use FreiLine\Component\Terminsuche\Site\Service\AppTexts;
use Joomla\CMS\Component\ComponentHelper;
use Joomla\CMS\Factory;
use Joomla\CMS\MVC\Controller\BaseController;

class AssetsController extends BaseController
{
    /** Erlaubte Farb-Einstellungen → CSS-Variable der Tools */
    private const COLORS = [
        'color_accent' => '--accent', 'color_accent2' => '--accent-2', 'color_accent3' => '--accent-3',
        'color_ink' => '--ink', 'color_ink_soft' => '--ink-soft', 'color_paper' => '--paper', 'color_line' => '--line',
    ];
    /** Nur lizenzfreie, selbst gehostete Schriften oder Systemschriften */
    private const FONTS = [
        'atkinson' => "'Atkinson Hyperlegible','Gill Sans',Seravek,Verdana,sans-serif",
        'system'   => "system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif",
    ];

    public function boot(): void
    {
        $app = (string) $this->input->getCmd('app', '');
        if (!isset(AppTexts::KEYS[$app])) { ApiController::send(404, ['Content-Type' => 'application/javascript; charset=utf-8'], '/* unbekannt */'); $this->app->close(); }

        // Texte: Sprachdatei der Komponente (de-DE) inkl. Overrides aus dem Backend
        $lang = Factory::getApplication()->getLanguage();
        $lang->load('com_terminsuche', JPATH_SITE, 'de-DE', true, true);
        $texts = ['de' => [], 'ch' => []];
        foreach (['de', 'ch'] as $lg) {
            foreach (AppTexts::KEYS[$app] as $k) {
                $const = 'COM_TERMINSUCHE_' . strtoupper($app) . '_' . strtoupper($lg) . '_' . strtoupper($k);
                if (!$lang->hasKey($const)) continue;
                $texts[$lg][$k] = $lang->_($const);
            }
        }

        // Design
        $p = ComponentHelper::getParams('com_terminsuche');
        $vars = [];
        foreach (self::COLORS as $opt => $var) {
            $c = trim((string) $p->get($opt, ''));
            if (preg_match('/\A#[0-9a-fA-F]{6}\z/D', $c) === 1) $vars[$var] = $c;
        }
        $font = (string) $p->get('font_body', 'atkinson');
        if ($font !== 'atkinson' && isset(self::FONTS[$font])) $vars['--body'] = self::FONTS[$font];

        $json = json_encode(['texts' => $texts, 'vars' => $vars], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);
        $js = "/* terminsuche: Texte und Design aus Joomla */\n"
            . "window.TSU_BOOT=$json;\n"
            . "(function(v){var s=document.documentElement.style;for(var k in v)s.setProperty(k,v[k]);})(window.TSU_BOOT.vars);\n";
        ApiController::send(200, [
            'Content-Type' => 'application/javascript; charset=utf-8',
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'public, max-age=300',
            'Cross-Origin-Resource-Policy' => 'same-origin',
        ], $js);
        $this->app->close();
    }
}
