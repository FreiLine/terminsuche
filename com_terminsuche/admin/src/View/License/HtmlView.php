<?php
/**
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\View\License;

\defined('_JEXEC') or die;

use FreiLine\Component\Terminsuche\Administrator\Core\JoomlaDb;
use FreiLine\Component\Terminsuche\Administrator\Core\LicenseService;
use Joomla\CMS\Factory;
use Joomla\CMS\Language\Text;
use Joomla\CMS\MVC\View\HtmlView as BaseHtmlView;
use Joomla\CMS\Toolbar\ToolbarHelper;
use Joomla\Database\DatabaseInterface;

/**
 * Einzelne Lizenz (seit 2.41.0): Kunde, Plan, Laufzeit, alle Rechnungen mit Zahlungen und das Journal.
 * Der Lizenzschlüssel ist nicht gespeichert (nur Hash); verlorene Schlüssel werden neu ausgestellt.
 */
class HtmlView extends BaseHtmlView
{
    public ?array $detail = null;
    public bool $isAdmin = false;

    public function display($tpl = null): void
    {
        $app = Factory::getApplication();
        $db = new JoomlaDb(Factory::getContainer()->get(DatabaseInterface::class));
        $svc = new LicenseService($db, []);
        $this->detail = $svc->licenseDetail($app->getInput()->getInt('seq', 0));
        $this->isAdmin = (bool) $app->getIdentity()->authorise('core.admin', 'com_terminsuche');
        ToolbarHelper::title(Text::_('COM_TERMINSUCHE_LICENSE_TITLE'), 'calendar');
        ToolbarHelper::back('COM_TERMINSUCHE_LICENSE_BACK', 'index.php?option=com_terminsuche&view=licenses');
        parent::display($tpl);
    }
}
