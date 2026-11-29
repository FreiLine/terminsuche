<?php
/**
 * Versand der Schlüssel-Mail (austauschbar: SMTP aus config.php oder Joomla-Mailer).
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

interface Mailer
{
    /** Ist ein zuverlässiger Versand eingerichtet? (sonst wird «Konto mit E-Mail» nicht angeboten) */
    public function enabled(): bool;
    public function send(string $to, string $subject, string $text): bool;
}
