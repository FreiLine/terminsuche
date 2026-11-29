<?php
/**
 * terminsuche – Optionen für Lizenzen/Rechnungen aus den Komponenten-Einstellungen (seit 2.24.0).
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or die;

use Joomla\Registry\Registry;

final class LicenseConfig
{
    /** @return array Optionen für LicenseApi / LicenseService */
    public static function options(Registry $p, string $baseUrl, ?string $provider = null): array
    {
        // Seit 2.60.0: Online-Zahlung über Payrexx (Schalter «aus» = Verhalten wie bisher, nur QR-Rechnung)
        $px = ['instance' => trim((string) $p->get('payrexx_instance', '')), 'key' => trim((string) $p->get('payrexx_api_key', '')), 'secret' => trim((string) $p->get('payrexx_webhook_secret', ''))];
        $online = (bool) $p->get('payrexx_enabled', 0) && PayrexxPayment::configured($px);
        return [
            'enabled'  => (bool) $p->get('premium_enabled', 0),
            // Seit 2.65.0: Team/Organisation = Grundpreis inkl. Konten + jedes weitere Konto (neue Optionen; die alten Optionen «je Person»/«Pauschale» werden nicht mehr gelesen)
            'prices'   => ['pro' => (string) $p->get('premium_price_pro', '29'), 'team' => (string) $p->get('premium_price_team_base', '59'), 'teamExtra' => (string) $p->get('premium_price_team_extra', '29.50'),
                           'org' => (string) $p->get('premium_price_org_base', '299'), 'orgExtra' => (string) $p->get('premium_price_org_extra', '29.90')],
            'vatRate'  => (string) $p->get('bill_vat_rate', '0'),
            'creditor' => [
                'name' => trim((string) $p->get('bill_name', '')), 'street' => trim((string) $p->get('bill_street', '')), 'nr' => trim((string) $p->get('bill_nr', '')),
                'zip' => trim((string) $p->get('bill_zip', '')), 'city' => trim((string) $p->get('bill_city', '')),
                'country' => strtoupper(trim((string) $p->get('bill_country', 'CH'))) ?: 'CH',
                'iban' => preg_replace('/\s+/', '', (string) $p->get('bill_iban', '')),
                'uid' => trim((string) $p->get('bill_uid', '')), 'vat_no' => trim((string) $p->get('bill_vat_no', '')),
                'footer' => trim((string) $p->get('bill_footer', '')),
            ],
            'contactMail' => trim((string) $p->get('bill_mail', '')),
            'notify'   => trim((string) $p->get('bill_notify', '')),
            'payDays'  => max(5, (int) $p->get('bill_pay_days', 30)),
            'graceDays' => max(0, (int) $p->get('bill_grace_days', 14)), // BACKWARD COMPATIBILITY: seit 2.119.0 nicht mehr verwendet (Kulanzfrist je Rhythmus)
            // Seit 2.119.0 (Entscheid 22.11.2026): Kulanzfrist nach Ablauf je Rhythmus – Monatsabo 1 Tag, Jahresabo 7 Tage
            'graceMonth' => max(0, min(14, (int) $p->get('bill_grace_month', 1))),
            'graceYear'  => max(0, min(30, (int) $p->get('bill_grace_year', 7))),
            // Seit 2.28.0: Option «Premium-Funktionen nur mit Lizenz» = Nein → längere Aufbewahrung ohne Schlüssel erlaubt (Testphase)
            'proOpen'  => (int) $p->get('pro_gate', 1) !== 1,
            'baseUrl'  => $baseUrl,
            // Seit 2.75.0: Schalter «QR-Rechnung aktiv» (Standard Ja = bisheriges Verhalten). Nein = nur Online-Zahlung (Payrexx).
            // Seit 2.119.0 (Entscheid 22.11.2026): QR-Rechnung vorerst komplett aus – die Option wird ignoriert, bezahlt wird nur über Payrexx.
            'qrEnabled' => false,
            // Seit 2.88.0: Frist (Tage) für die Freigabe von Vereinsbestellungen; die Kartenreservation hält je nach Herausgeber nur ca. 7–30 Tage
            'clubReviewDays' => max(1, min(28, (int) $p->get('club_review_days', LicenseService::REVIEW_DAYS))),
            // Seit 2.136.0 (Widerruf): automatische Rückerstattung per Payrexx-API (Standard Ja = Entscheid des Inhabers 29.11.2026; Nein = alle Widerrufe manuell)
            // und Empfängeradresse der Widerruf-Meldung (Standard kontakt@terminsuche.ch)
            'withdrawAuto' => (int) $p->get('withdraw_auto', 1) === 1,
            'withdrawMail' => trim((string) $p->get('withdraw_mail', '')),
            // Seit 2.136.1: Aufbewahrung des Widerrufs-Registers in Jahren (Standard 10; die Datenschutzerklärung nennt 10 Jahre)
            'withdrawKeepYears' => max(1, min(30, (int) $p->get('withdraw_keep_years', 10))),
            // Seit 2.137.0: Konto-Pflicht bei der Premium-Bestellung (Komfort-Konto mit Reset-Link per E-Mail). Standard Ja; Nein = Notausschalter (Verhalten wie bis 2.136.1).
            'accRequired' => (int) $p->get('acc_required', 1) === 1,
            'provider' => $provider ?? ($online ? 'payrexx' : 'invoice'),
            'payrexx'  => $px,
        ];
    }

    /** Sind Premium-Schalter und Rechnungsangaben (gültige IBAN, Adresse) vollständig? */
    public static function orderReady(array $o): bool
    {
        $c = (array) $o['creditor'];
        $addr = $c['name'] !== '' && $c['street'] !== '' && $c['zip'] !== '' && $c['city'] !== '';
        // Seit 2.75.0: Bei «QR-Rechnung aktiv = Nein» genügt die Adresse; dafür muss die Online-Zahlung (Payrexx) aktiv sein, sonst gäbe es keine Zahlart.
        if (($o['qrEnabled'] ?? true) === false) return !empty($o['enabled']) && ($o['provider'] ?? '') === 'payrexx' && $addr;
        return !empty($o['enabled']) && QrBill::validIban((string) $c['iban']) && $addr;
    }
}
