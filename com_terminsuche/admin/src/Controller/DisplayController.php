<?php
/**
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Controller;

\defined('_JEXEC') or die;

use Joomla\CMS\MVC\Controller\BaseController;

/** Backend: zeigt die Übersicht (Dashboard). */
class DisplayController extends BaseController
{
    protected $default_view = 'dashboard';
}
