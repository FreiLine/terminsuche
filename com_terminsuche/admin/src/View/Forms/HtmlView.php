<?php
/**
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\View\Forms;

\defined('_JEXEC') or die;

use FreiLine\Component\Terminsuche\Administrator\Core\JoomlaDb;
use Joomla\CMS\Factory;
use Joomla\CMS\Language\Text;
use Joomla\CMS\MVC\View\HtmlView as BaseHtmlView;
use Joomla\CMS\Toolbar\ToolbarHelper;
use Joomla\Database\DatabaseInterface;

/** Liste der Umfragen (Formulare) – nur Metadaten (Inhalte sind verschlüsselt). */
class HtmlView extends BaseHtmlView
{
    public const PER_PAGE = 50;
    public array $items = [];
    public int $total = 0;
    public int $page = 1;
    public string $filter = 'all';

    public function display($tpl = null): void
    {
        $app = Factory::getApplication(); $in = $app->getInput();
        $db = new JoomlaDb(Factory::getContainer()->get(DatabaseInterface::class));
        $this->filter = \in_array($in->getCmd('filter', 'all'), ['all', 'open', 'closed', 'import'], true) ? $in->getCmd('filter', 'all') : 'all';
        $where = ['all' => '1=1', 'open' => 'closed = 0', 'closed' => 'closed = 1', 'import' => "source = 'import'"][$this->filter];
        $p = $db->t('forms');
        $this->total = (int) ($db->one("SELECT COUNT(*) AS n FROM $p WHERE $where")['n'] ?? 0);
        $this->page = max(1, min((int) ceil(max(1, $this->total) / self::PER_PAGE), $in->getInt('page', 1)));
        $this->items = $db->all("SELECT id, closed, created_at, expires_at, responses_count, source FROM $p WHERE $where ORDER BY created_at DESC LIMIT " . self::PER_PAGE . ' OFFSET ' . (($this->page - 1) * self::PER_PAGE));

        ToolbarHelper::title(Text::_('COM_TERMINSUCHE_FORMS_TITLE'), 'calendar');
        if ($app->getIdentity()->authorise('core.delete', 'com_terminsuche')) {
            ToolbarHelper::deleteList('COM_TERMINSUCHE_FORMS_DELETE_CONFIRM', 'forms.delete');
        }
        if ($app->getIdentity()->authorise('core.admin', 'com_terminsuche')) ToolbarHelper::preferences('com_terminsuche');
        parent::display($tpl);
    }
}
