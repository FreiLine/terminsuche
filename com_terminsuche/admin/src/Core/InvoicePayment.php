<?php
/**
 * terminsuche – Zahlung per Rechnung mit QR-Zahlteil (Standard, kein Fremdanbieter).
 * Die Zahlung wird im Backend als «bezahlt» erfasst (Bestellungen → Bezahlt).
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

final class InvoicePayment implements PaymentProvider
{
    public function id(): string { return 'invoice'; }
    public function checkoutUrl(array $order, string $returnUrl): ?string { return null; }
    public function handleWebhook(Request $req): ?array { return null; }
}
