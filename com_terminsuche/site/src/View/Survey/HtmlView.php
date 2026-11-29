<?php
/**
 * terminsuche – Ansicht der Umfragen (Frontend).
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Site\View\Survey;

\defined('_JEXEC') or die;

use FreiLine\Component\Terminsuche\Site\View\AppView;

class HtmlView extends AppView
{
    protected string $app = 'f';
    protected string $asset = 'com_terminsuche.survey';
    protected string $task = 'api.form';
    protected string $defaultTitleKey = 'COM_TERMINSUCHE_VIEW_SURVEY_TITLE';
}
