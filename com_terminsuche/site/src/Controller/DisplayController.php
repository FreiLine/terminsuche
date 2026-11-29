<?php
/**
 * terminsuche – Standard-Controller des Frontends.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Site\Controller;

\defined('_JEXEC') or die;

use Joomla\CMS\MVC\Controller\BaseController;

class DisplayController extends BaseController
{
    protected $default_view = 'termin';

    public function display($cachable = false, $urlparams = [])
    {
        $view = (string) $this->input->getCmd('view', $this->default_view);

        if (!\in_array($view, ['termin', 'survey', 'premium', 'features'], true)) {
            throw new \Exception('Not found', 404);
        }

        // Werkzeugseiten enthalten Schlüssel im Link-Fragment und werden nie zwischengespeichert.
        return parent::display(false, $urlparams);
    }
}
