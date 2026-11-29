<?php
/**
 * terminsuche – Komponentenklasse.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

namespace FreiLine\Component\Terminsuche\Administrator\Extension;

\defined('_JEXEC') or die;

use Joomla\CMS\Component\Router\RouterServiceInterface;
use Joomla\CMS\Component\Router\RouterServiceTrait;
use Joomla\CMS\Extension\MVCComponent;

/**
 * Ersetzt die generische MVCComponent, damit die Komponente einen eigenen
 * Site-Router anbieten kann (siehe Site\Service\Router). Sonst unverändert.
 */
class TerminsucheComponent extends MVCComponent implements RouterServiceInterface
{
    use RouterServiceTrait;
}
