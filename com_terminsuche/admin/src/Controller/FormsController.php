<?php
/**
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Controller;

\defined('_JEXEC') or die;

use FreiLine\Component\Terminsuche\Administrator\Core\FormApi;
use FreiLine\Component\Terminsuche\Administrator\Core\JoomlaDb;
use FreiLine\Component\Terminsuche\Administrator\Core\Legacy;
use FreiLine\Component\Terminsuche\Administrator\Core\Request;
use FreiLine\Component\Terminsuche\Administrator\Core\Support;
use Joomla\CMS\Component\ComponentHelper;
use Joomla\CMS\Factory;
use Joomla\CMS\Language\Text;
use Joomla\CMS\MVC\Controller\BaseController;
use Joomla\CMS\Router\Route;
use Joomla\Database\DatabaseInterface;

/** Verwaltung: ausgewählte Umfragen samt Antworten endgültig löschen (z. B. bei Missbrauch). */
class FormsController extends BaseController
{
    public function delete(): void
    {
        $this->checkToken();
        if (!$this->app->getIdentity()->authorise('core.delete', 'com_terminsuche')) throw new \Exception(Text::_('JERROR_ALERTNOAUTHOR'), 403);
        $ids = array_filter((array) $this->input->post->get('cid', [], 'array'), fn ($v) => \is_string($v) && Support::validId($v));
        $db = new JoomlaDb(Factory::getContainer()->get(DatabaseInterface::class));
        $api = new FormApi($db, new Request('GET', '', [], '', []), ['legacyDir' => Legacy::formDir(ComponentHelper::getParams('com_terminsuche'))]);
        $n = 0;
        foreach ($ids as $id) $n += $db->transaction(fn () => $api->deleteForm($id));
        $this->app->enqueueMessage(Text::plural('COM_TERMINSUCHE_N_FORMS_DELETED', $n));
        $this->setRedirect(Route::_('index.php?option=com_terminsuche&view=forms', false));
    }
}
