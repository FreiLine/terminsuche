<?php
/**
 * Versand der Schlüssel-Mail über den Mailer von Joomla
 * (System → Konfiguration → Server → Mail: SMTP-Zugangsdaten dort pflegen).
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Site\Service;

\defined('_JEXEC') or die;

use FreiLine\Component\Terminsuche\Administrator\Core\FormApi;
use FreiLine\Component\Terminsuche\Administrator\Core\HtmlMailer;
use FreiLine\Component\Terminsuche\Administrator\Core\Mailer;
use Joomla\CMS\Factory;
use FreiLine\Component\Terminsuche\Administrator\Core\PriorityMailer;
use Joomla\CMS\Mail\MailerFactoryInterface;

final class JoomlaMailer implements PriorityMailer
{
    /** Nur SMTP gilt als zuverlässig (PHP-mail() funktioniert beim Hosting nicht). */
    public function enabled(): bool
    {
        $app = Factory::getApplication();
        return (bool) $app->get('mailonline', 1) && $app->get('mailer') === 'smtp' && (string) $app->get('smtphost') !== ''
            && FormApi::validEmail((string) $app->get('mailfrom'));
    }

    public function send(string $to, string $subject, string $text): bool
    {
        return $this->deliver($to, $subject, $text, null);
    }

    /** Seit 2.77.0: HTML-Mail mit Klartext als Alternative (AltBody) */
    public function sendHtml(string $to, string $subject, string $text, string $html): bool
    {
        return $this->deliver($to, $subject, $text, $html);
    }

    /** Seit 2.136.0: Mail mit Wichtigkeit «hoch» (Widerruf-Meldung an den Betreiber) */
    public function sendPriority(string $to, string $subject, string $text, string $html): bool
    {
        return $this->deliver($to, $subject, $text, $html, true);
    }

    private function deliver(string $to, string $subject, string $text, ?string $html, bool $high = false): bool
    {
        if (!FormApi::validEmail($to)) return false;
        try {
            $app = Factory::getApplication();
            $mail = Factory::getContainer()->get(MailerFactoryInterface::class)->createMailer();
            $mail->setSender([(string) $app->get('mailfrom'), (string) $app->get('fromname', 'terminsuche.ch')]);
            $mail->addRecipient($to);
            $mail->setSubject($subject);
            if ($html === null) {
                $mail->setBody($text);
                $mail->isHtml(false);
            } else {
                $mail->isHtml(true);
                $mail->setBody($html);
                $mail->AltBody = $text;
            }
            if (method_exists($mail, 'addCustomHeader')) $mail->addCustomHeader('Auto-Submitted', 'auto-generated');
            if ($high) { // seit 2.136.0: Wichtigkeit hoch (Importance für Outlook/Apple Mail, X-Priority für ältere Programme)
                $mail->Priority = 1;
                if (method_exists($mail, 'addCustomHeader')) { $mail->addCustomHeader('Importance', 'High'); $mail->addCustomHeader('X-MSMail-Priority', 'High'); }
            }
            return (bool) $mail->send();
        } catch (\Throwable $e) {
            error_log('terminsuche mail: ' . $e->getMessage());
            return false;
        }
    }
}
