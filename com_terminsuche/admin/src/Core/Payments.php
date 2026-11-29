<?php
/**
 * terminsuche – Register der Zahlungsanbieter. Neue Anbieter hier eintragen.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

final class Payments
{
    /**
     * @param array $options Optionen aus LicenseConfig::options() (Zugangsdaten des Anbieters); seit 2.60.0, optional
     *                       (BACKWARD COMPATIBILITY: bisherige Aufrufe ohne Optionen funktionieren unverändert)
     */
    public static function provider(string $id, array $options = []): ?PaymentProvider
    {
        return match ($id) {
            'invoice' => new InvoicePayment(),
            // Seit 2.60.0: nur verfügbar, wenn Instanzname und API-Schlüssel hinterlegt sind
            'payrexx' => PayrexxPayment::configured((array) ($options['payrexx'] ?? [])) ? new PayrexxPayment($options) : null,
            default   => null, // künftig: 'stripe', 'twint', 'datatrans' …
        };
    }

    /** Anbieter, die Zahlungsbestätigungen per Webhook liefern können */
    public static function webhookProviders(): array { return ['payrexx']; }
}
