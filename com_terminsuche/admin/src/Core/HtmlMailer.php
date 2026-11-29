<?php
/**
 * Seit 2.77.0 (additiv): Mailer, die zusätzlich HTML-Mails (mit Klartext als Alternative) senden können.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

interface HtmlMailer extends Mailer
{
    public function sendHtml(string $to, string $subject, string $text, string $html): bool;
}
