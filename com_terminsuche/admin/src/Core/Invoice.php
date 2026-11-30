<?php
/**
 * terminsuche – Rechnung als PDF mit QR-Zahlteil.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

final class Invoice
{
    /** Seit 2.89.18: feste Fusszeile aller Belege */
    private const FOOTER = 'Terminsuche.ch | FreiLine GmbH | 5420 Ehrendingen | kontakt@terminsuche.ch';

    private static function d(int $ts): string
    {
        return (new \DateTimeImmutable('@' . $ts))->setTimezone(new \DateTimeZone('Europe/Zurich'))->format('d.m.Y');
    }

    /**
     * @param array $o Bestellung: number, seq, created_at, due_at, period_from, period_to, plan, seats, period, amount, vat_rate, lang, type, ref_type, reference, billing[]
     * @param array $c Rechnungssteller: name, street, nr, zip, city, country, iban, uid, vat_no, mail, footer
     */
    public static function pdf(array $o, array $c): string
    {
        $lang = LicenseTexts::lang((string) $o['lang']);
        $t = static fn (string $k): string => LicenseTexts::inv($lang, $k);
        $b = (array) $o['billing'];
        $pdf = new PdfWriter();
        // Seit 2.139.2: Farben des Design-Systems 2.132 (wie Mails 2.139.0): Tinte #1A1730, gedämpft #5A5672 (6.9:1 auf Weiss),
        // Tönung #EEEBFD, Linien #E3E0EE/#CFCAE0, Akzent #5B43E8; Schrift Atkinson Hyperlegible (PdfWriter). Der QR-Zahlteil bleibt normgerecht.
        $ink = [0.102, 0.09, 0.188]; $soft = [0.353, 0.337, 0.447];
        $tint = [0.933, 0.922, 0.992]; $line = [0.89, 0.878, 0.933]; $lineS = [0.812, 0.792, 0.878]; $acc = [0.357, 0.263, 0.91];
        $pdf->ink = $ink;

        // Seit 2.89.18: Kopfzeile wie in den Mails; seit 2.139.2 wie die Mails 2.139.0: weiss mit Linie unten, Logo mit runden Ecken
        // und Wortmarke «termin|suche|.ch» (Tinte/Akzent/gedämpft). Höhe 24 mm unverändert, damit alles darunter an seinem Platz bleibt.
        $pdf->image(PdfLogo::dataWhite(), PdfLogo::PX, 20, 6, 12);
        $wx = 35.0;
        $pdf->text($wx, 15.6, 'termin', 19, true, 'l', $ink); $wx += PdfWriter::width('termin', 19, true);
        $pdf->text($wx, 15.6, 'suche', 19, true, 'l', $acc); $wx += PdfWriter::width('suche', 19, true);
        $pdf->text($wx, 15.6, '.ch', 19, true, 'l', $soft);
        $pdf->line(0, 24, 210, 24, 0.3, $line);

        // Absender
        $y = 36.0;
        $pdf->text(20, $y, $c['name'], 12, true);
        $pdf->text(20, $y + 5.0, trim($c['street'] . ' ' . $c['nr']), 9, false, 'l', $soft);
        $pdf->text(20, $y + 9.5, trim($c['zip'] . ' ' . $c['city']), 9, false, 'l', $soft);
        $ln = [];
        if (($c['uid'] ?? '') !== '') $ln[] = $t('uid') . ' ' . $c['uid'];
        if (($c['vat_no'] ?? '') !== '') $ln[] = $t('vat_no') . ' ' . $c['vat_no'];
        if (($c['mail'] ?? '') !== '') $ln[] = $c['mail'];
        $yy = $y + 14.0;
        foreach ($ln as $s) { $pdf->text(20, $yy, $s, 9, false, 'l', $soft); $yy += 4.5; }

        // Empfängeradresse (Fensterlage rechts)
        $ay = 52.0; $ax = 118.0;
        $lines = [];
        if (($b['company'] ?? '') !== '') { $lines[] = $b['company']; if (($b['name'] ?? '') !== '') $lines[] = $b['name']; }
        else $lines[] = (string) ($b['name'] ?? '');
        $lines[] = trim(($b['street'] ?? '') . ' ' . ($b['nr'] ?? ''));
        $lines[] = trim(($b['zip'] ?? '') . ' ' . ($b['city'] ?? '')) . (($b['country'] ?? 'CH') !== 'CH' ? ', ' . $b['country'] : '');
        foreach ($lines as $i => $s) $pdf->text($ax, $ay + $i * 4.8, $s, 10);

        // Titel und Eckdaten
        $ty = 88.0;
        $rc = \is_array($c['receipt'] ?? null) ? $c['receipt'] : null; // seit 2.89.12: Quittung statt Rechnung (BACKWARD COMPATIBILITY: ohne 'receipt' unveränderte Rechnung)
        $title = ($rc ? (!empty($rc['free']) ? $t('licDoc') : $t('receipt')) : $t('number')) . ' ' . $o['number'] . (($o['type'] ?? 'new') === 'renewal' ? ' (' . $t('renewal') . ')' : '');
        $pdf->text(20, $ty, $title, 14, true);
        if ($rc) {
            $pdf->text(20, $ty + 6.5, $t('date') . ': ' . self::d((int) $o['created_at']) . (!empty($rc['free']) ? '' : '     ' . $t('paidOn') . ': ' . self::d((int) $rc['paid_at'])), 9.5, false, 'l', $soft);
            $pdf->text(20, $ty + 11.0, $t('via') . ': ' . (string) $rc['via'] . (($rc['ref'] ?? '') !== '' ? '     ' . $t('payRef') . ': ' . (string) $rc['ref'] : ''), 9.5, false, 'l', $soft);
        } else {
            $pdf->text(20, $ty + 6.5, $t('date') . ': ' . self::d((int) $o['created_at']) . '     ' . $t('due') . ': ' . self::d((int) $o['due_at']), 9.5, false, 'l', $soft);
        }

        // Tabelle
        $hy = $ty + ($rc ? 21.0 : 17.0);
        $pdf->roundRect(20, $hy - 4.6, 170, 6.6, 1.6, $tint); // seit 2.139.2: getönt mit Radius 6 px (Design-System)
        $pdf->text(22, $hy, $t('desc'), 9, true);
        $pdf->text(132, $hy, $t('qty'), 9, true, 'r');
        $pdf->text(158, $hy, $t('price'), 9, true, 'r');
        $pdf->text(188, $hy, $t('amount'), 9, true, 'r');
        $ry = $hy + 7.0;
        $name = LicenseTexts::planName($lang, (string) $o['plan'], (string) $o['period'], $rc !== null && !empty($rc['free'])); // Lizenzbeleg: ohne «Jahresabo»
        $seats = (int) $o['seats'];
        // Seit 2.65.0: Rechnung für die nachträgliche Erweiterung um Konten (BACKWARD COMPATIBILITY: andere Typen unverändert)
        if (($o['type'] ?? 'new') === 'seats') $name .= ' – ' . str_replace('{n}', (string) $seats, $t('seatsAdd'));
        $pdf->text(22, $ry, $name, 10);
        // Seit 2.50.0: Vermerk Vereinsrabatt (BACKWARD COMPATIBILITY: fehlt «club» in den Rechnungsdaten, bleibt die Zeile unverändert)
        $bd = \is_array($o['billing'] ?? null) ? $o['billing'] : (array) json_decode((string) ($o['billing'] ?? ''), true); // 2.65.0: Bestellung kann bereits als Array vorliegen
        $clubNote = (($bd['club'] ?? false) === true) ? ' · ' . $t('club') : '';
        // Seit 2.89.17: Laufzeit (unbefristet möglich) und Lizenzumfang stehen auf ALLEN Belegen (Rechnung, Quittung, Lizenzbeleg)
        $to = LicenseService::isUnlimited((int) $o['period_to']) ? LicenseTexts::unlimited($lang) : self::d((int) $o['period_to']);
        $pdf->text(22, $ry + 4.8, $t('service') . ': ' . self::d((int) $o['period_from']) . ' – ' . $to . $clubNote, 8.5, false, 'l', $soft);
        if (($o['type'] ?? 'new') !== 'seats') $pdf->text(22, $ry + 9.0, $t('scope') . ': ' . $seats . ' ' . ($seats === 1 ? $t('seat1') : $t('seats')), 8.5, false, 'l', $soft); // Erweiterungs-Rechnungen nennen die Konten bereits in der Beschreibung
        $ex = 4.4;
        $qtyText = ($o['plan'] === 'team' || $o['plan'] === 'org') && ($o['type'] ?? 'new') !== 'seats' ? $seats . ' ' . $t('seats') : '1';
        $pdf->text(132, $ry, $qtyText, 10, false, 'r');
        $amt = (int) $o['amount'];
        $pdf->text(158, $ry, Pricing::fmt($amt), 10, false, 'r');
        $pdf->text(188, $ry, Pricing::fmt($amt), 10, false, 'r');
        $pdf->line(20, $ry + 9.0 + $ex, 190, $ry + 9.0 + $ex, 0.25, $lineS);
        $pdf->text(158, $ry + 16.0 + $ex, $t('total'), 10.5, true, 'r');
        $pdf->text(188, $ry + 16.0 + $ex, Pricing::fmt($amt), 10.5, true, 'r');
        $y2 = $ry + 22.0 + $ex;
        $vr = (float) ($o['vat_rate'] ?? 0);
        if ($vr > 0) {
            $vat = (int) round($amt - $amt / (1 + $vr / 100));
            $pdf->text(188, $y2, str_replace(['{r}', '{v}'], [rtrim(rtrim(number_format($vr, 2, '.', ''), '0'), '.'), Pricing::fmt($vat)], $t('vat_incl')), 8.5, false, 'r', $soft);
            $y2 += 5.0;
        }

        // Hinweise
        $y3 = $y2 + 8.0;
        // Seit 2.89.18: feste Grusszeile unter dem Rechnungsbetrag (alle Belege)
        foreach (PdfWriter::wrap($t('greet'), 170, 10) as $s) { $pdf->text(20, $y3, $s, 10); $y3 += 4.8; }
        $y3 += 1.7;
        foreach (PdfWriter::wrap($rc ? (!empty($rc['free']) ? $t('freeNote') : $t('receiptNote')) : $t('note'), 170, 9) as $s) { $pdf->text(20, $y3, $s, 9, false, 'l', $soft); $y3 += 4.4; }
        if (($c['footer'] ?? '') !== '') {
            $y3 += 2.0;
            foreach (PdfWriter::wrap((string) $c['footer'], 170, 9) as $s) { $pdf->text(20, $y3, $s, 9, false, 'l', $soft); $y3 += 4.4; }
        }

        // QR-Zahlteil
        $cdtr = ['name' => $c['name'], 'street' => $c['street'], 'nr' => $c['nr'], 'zip' => $c['zip'], 'city' => $c['city'], 'country' => $c['country']];
        $dbtr = [
            'name' => (string) (($b['company'] ?? '') !== '' ? $b['company'] : ($b['name'] ?? '')),
            'street' => (string) ($b['street'] ?? ''), 'nr' => (string) ($b['nr'] ?? ''),
            'zip' => (string) ($b['zip'] ?? ''), 'city' => (string) ($b['city'] ?? ''), 'country' => (string) ($b['country'] ?? 'CH'),
        ];
        if (!$rc && ($c['qr'] ?? true) !== false) QrBill::draw($pdf, $lang, (string) $c['iban'], $cdtr, $amt, $dbtr, (string) $o['ref_type'], (string) $o['reference'], str_replace('{n}', (string) $o['number'], $t('msg')));
        // Seit 2.89.18: feste Fusszeile; mit QR-Zahlteil oberhalb der Trennlinie des Zahlteils, sonst am Seitenende
        $fy = (!$rc && ($c['qr'] ?? true) !== false) ? 186.0 : 284.0;
        $pdf->line(20, $fy - 4.2, 190, $fy - 4.2, 0.25, $line);
        $pdf->text(105, $fy, self::FOOTER, 8.5, false, 'c', $soft);
        return $pdf->output();
    }
}
