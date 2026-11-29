<?php
/**
 * terminsuche – Mail mit hoher Wichtigkeit (seit 2.136.0, Widerruf-Meldung an den Betreiber).
 *
 * Optionale Erweiterung eines Mailers: setzt «Importance: High», «X-Priority: 1» und «X-MSMail-Priority: High». Mailer ohne diese
 * Schnittstelle versenden die Meldung als normale Mail (siehe MailHtml::sendPriority) – nichts geht verloren.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

interface PriorityMailer extends HtmlMailer
{
    /** HTML-Mail (Klartext als Alternative) mit Wichtigkeit «hoch» */
    public function sendPriority(string $to, string $subject, string $text, string $html): bool;
}
