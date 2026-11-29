<?php
/**
 * terminsuche – Site-Router der Komponente.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace FreiLine\Component\Terminsuche\Site\Service;

\defined('_JEXEC') or die;

use Joomla\CMS\Application\SiteApplication;
use Joomla\CMS\Component\Router\RouterView;
use Joomla\CMS\Component\Router\RouterViewConfiguration;
use Joomla\CMS\Component\Router\Rules\MenuRules;
use Joomla\CMS\Component\Router\Rules\NomenuRules;
use Joomla\CMS\Component\Router\Rules\StandardRules;
use Joomla\CMS\Menu\AbstractMenu;

/**
 * Macht die Adressen der beiden Ansichten berechenbar.
 *
 * Ohne eigenen Router weiss Joomla nicht, welche Variablen ein Menüpunkt
 * bereits abdeckt, und hängt `?view=…` an die Menüadresse oder fällt auf
 * /component/terminsuche zurück. Mit diesem Router gilt:
 *
 *   Menüpunkt «Umfragen»   → /umfragen           (statt /umfragen?view=survey)
 *   Kontoansicht           → /umfragen?mode=account
 *   ohne Menüpunkt         → /component/terminsuche/termin bzw. …/survey
 *
 * BACKWARD COMPATIBILITY: Teilnehmer- und Adminlinks (/?p=…, /?s=…, /u/…)
 * laufen weiterhin über das Systemplugin und sind von diesem Router
 * nicht betroffen. Die Ansichten haben keine IDs, daher keine Segment-Regeln.
 */
class Router extends RouterView
{
    public function __construct(SiteApplication $app, AbstractMenu $menu)
    {
        $this->registerView(new RouterViewConfiguration('termin'));
        $this->registerView(new RouterViewConfiguration('survey'));
        $this->registerView(new RouterViewConfiguration('premium')); // seit 2.20.0
        $this->registerView(new RouterViewConfiguration('features')); // seit 2.38.0

        parent::__construct($app, $menu);

        $this->attachRule(new MenuRules($this));
        $this->attachRule(new StandardRules($this));
        $this->attachRule(new NomenuRules($this));
    }
}
