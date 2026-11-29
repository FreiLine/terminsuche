<?php
/**
 * terminsuche – Schnittstelle für Zahlungsanbieter (vorbereitet, seit 2.24.0).
 *
 * Heute wird ausschliesslich per Rechnung mit QR-Zahlteil bezahlt (Klasse InvoicePayment). Ein künftiger
 * Online-Zahlungsanbieter implementiert diese Schnittstelle und wird in Payments::provider() registriert:
 *  - checkoutUrl(): Adresse beim Anbieter, auf die die Kundin nach der Bestellung weitergeleitet wird
 *    (nur Weiterleitung – es werden keine Skripte des Anbieters eingebunden);
 *  - handleWebhook(): prüft die Signatur der Zahlungsbestätigung und nennt die bezahlte Bestellung.
 * Die Freischaltung läuft immer über LicenseService::markPaid(), egal wer die Zahlung meldet.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

interface PaymentProvider
{
    /** Kurzname, in der Bestellung gespeichert (z. B. «invoice») */
    public function id(): string;

    /** Weiterleitungsadresse für die Zahlung beim Anbieter; null = keine Weiterleitung (Rechnung) */
    public function checkoutUrl(array $order, string $returnUrl): ?string;

    /** @return array{order:string,ref:string}|null Bestellnummer und Anbieter-Referenz einer bestätigten Zahlung, sonst null */
    public function handleWebhook(Request $req): ?array;
}
