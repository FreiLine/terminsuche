<?php
/**
 * terminsuche – QR-Rechnung (Swiss QR Code, Zahlteil mit Empfangsschein), Version 2.x der
 * «Swiss Implementation Guidelines QR-bill». Erzeugt Nutzdaten, Referenz und den Zahlteil als PDF.
 *
 * Wichtig: Die Adresse wird strukturiert («S») übergeben (kombinierte Adressen sind nicht mehr zulässig).
 * Vor dem produktiven Einsatz ist die Datei mit dem Validierungsdienst der SIX bzw. der Bank zu prüfen.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

final class QrBill
{
    /** Beschriftungen des Zahlteils je Sprache (amtliche Bezeichnungen) */
    public const LABELS = [
        'de' => ['receipt' => 'Empfangsschein', 'payment' => 'Zahlteil', 'account' => 'Konto / Zahlbar an', 'ref' => 'Referenz', 'info' => 'Zusätzliche Informationen', 'payer' => 'Zahlbar durch', 'cur' => 'Währung', 'amt' => 'Betrag', 'point' => 'Annahmestelle', 'cut' => 'Vor der Einzahlung abzutrennen'],
        'fr' => ['receipt' => 'Récépissé', 'payment' => 'Section paiement', 'account' => 'Compte / Payable à', 'ref' => 'Référence', 'info' => 'Informations supplémentaires', 'payer' => 'Payable par', 'cur' => 'Monnaie', 'amt' => 'Montant', 'point' => 'Point de dépôt', 'cut' => 'A détacher avant le versement'],
        'it' => ['receipt' => 'Ricevuta', 'payment' => 'Sezione di pagamento', 'account' => 'Conto / Pagabile a', 'ref' => 'Riferimento', 'info' => 'Informazioni aggiuntive', 'payer' => 'Pagabile da', 'cur' => 'Valuta', 'amt' => 'Importo', 'point' => 'Punto di accettazione', 'cut' => 'Da staccare prima del versamento'],
        'en' => ['receipt' => 'Receipt', 'payment' => 'Payment part', 'account' => 'Account / Payable to', 'ref' => 'Reference', 'info' => 'Additional information', 'payer' => 'Payable by', 'cur' => 'Currency', 'amt' => 'Amount', 'point' => 'Acceptance point', 'cut' => 'Separate before paying in'],
    ];

    // ---------------------------------------------------------------- IBAN und Referenzen
    public static function cleanIban(string $iban): string { return strtoupper(preg_replace('/\s+/', '', $iban)); }

    /** IBAN (CH/LI, 21 Zeichen) mit Prüfziffer */
    public static function validIban(string $iban): bool
    {
        $i = self::cleanIban($iban);
        if (preg_match('/\A(CH|LI)[0-9]{2}[0-9A-Z]{17}\z/D', $i) !== 1) return false;
        return self::mod97($i) === 1;
    }

    /** QR-IBAN: Institutskennung (Stellen 5–9) 30000–31999 */
    public static function isQrIban(string $iban): bool
    {
        $i = (int) substr(self::cleanIban($iban), 4, 5);
        return $i >= 30000 && $i <= 31999;
    }

    private static function mod97(string $s): int
    {
        $s = substr($s, 4) . substr($s, 0, 4);
        $n = '';
        foreach (str_split($s) as $c) $n .= ctype_alpha($c) ? (string) (\ord($c) - 55) : $c;
        $r = 0;
        foreach (str_split($n, 7) as $chunk) $r = (int) (($r . $chunk) % 97);
        return $r;
    }

    /** QR-Referenz (27 Ziffern, Modulo-10 rekursiv) aus einer Zahl */
    public static function qrReference(int|string $n): string
    {
        $base = str_pad((string) $n, 26, '0', STR_PAD_LEFT);
        $table = [0, 9, 4, 6, 8, 2, 7, 1, 3, 5];
        $carry = 0;
        foreach (str_split($base) as $d) $carry = $table[($carry + (int) $d) % 10];
        return $base . ((10 - $carry) % 10);
    }

    /** Creditor Reference nach ISO 11649 («RF…»), max. 25 Zeichen */
    public static function scorReference(string $core): string
    {
        $core = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $core));
        $core = substr($core, 0, 21);
        $n = '';
        foreach (str_split($core . 'RF00') as $c) $n .= ctype_alpha($c) ? (string) (\ord($c) - 55) : $c;
        $r = 0; foreach (str_split($n, 7) as $chunk) $r = (int) (($r . $chunk) % 97);
        return 'RF' . str_pad((string) (98 - $r), 2, '0', STR_PAD_LEFT) . $core;
    }

    /** Referenztyp und -wert für eine Rechnung (QR-IBAN → QRR, sonst SCOR) */
    public static function reference(string $iban, int $orderSeq, string $orderNumber): array
    {
        return self::isQrIban($iban) ? ['QRR', self::qrReference($orderSeq)] : ['SCOR', self::scorReference(str_replace('-', '', $orderNumber))];
    }

    public static function formatReference(string $type, string $ref): string
    {
        if ($type === 'QRR') return trim(strrev(chunk_split(strrev($ref), 5, ' '))); // 5er-Gruppen von rechts
        if ($type === 'SCOR') return trim(chunk_split($ref, 4, ' '));
        return '';
    }

    public static function formatIban(string $iban): string { return trim(chunk_split(self::cleanIban($iban), 4, ' ')); }

    // ---------------------------------------------------------------- Nutzdaten
    /**
     * @param array{name:string,street:string,nr:string,zip:string,city:string,country:string} $cdtr Empfänger
     * @param array{name:string,street:string,nr:string,zip:string,city:string,country:string}|null $dbtr Zahlungspflichtiger
     */
    public static function payload(string $iban, array $cdtr, int $amountCents, ?array $dbtr, string $refType, string $ref, string $message): string
    {
        $l = [
            'SPC', '0200', '1', self::cleanIban($iban),
            'S', self::c($cdtr['name'], 70), self::c($cdtr['street'], 70), self::c($cdtr['nr'], 16), self::c($cdtr['zip'], 16), self::c($cdtr['city'], 35), $cdtr['country'],
            '', '', '', '', '', '', '', // Endgültiger Zahlungsempfänger (reserviert)
            number_format($amountCents / 100, 2, '.', ''), 'CHF',
        ];
        if ($dbtr) array_push($l, 'S', self::c($dbtr['name'], 70), self::c($dbtr['street'], 70), self::c($dbtr['nr'], 16), self::c($dbtr['zip'], 16), self::c($dbtr['city'], 35), $dbtr['country']);
        else array_push($l, '', '', '', '', '', '', '');
        array_push($l, $refType, $ref, self::c($message, 140), 'EPD');
        return implode("\n", $l);
    }

    /** Zeichen des Swiss-QR-Zeichensatzes (Latin-1-Teilmenge); Zeilenumbrüche und Überlänge entfernt */
    private static function c(string $s, int $max): string
    {
        $s = trim(preg_replace('/\s+/u', ' ', $s));
        $s = preg_replace('/[^\x20-\x7E\x{00A0}-\x{00FF}]/u', '', $s) ?? '';
        return mb_substr($s, 0, $max);
    }

    // ---------------------------------------------------------------- Zahlteil zeichnen
    /**
     * Zeichnet Empfangsschein und Zahlteil in den unteren 105 mm der Seite.
     * @param array{name:string,street:string,nr:string,zip:string,city:string,country:string} $cdtr
     * @param array{name:string,street:string,nr:string,zip:string,city:string,country:string}|null $dbtr
     */
    public static function draw(PdfWriter $pdf, string $lang, string $iban, array $cdtr, int $amountCents, ?array $dbtr, string $refType, string $ref, string $message): void
    {
        $L = self::LABELS[$lang] ?? self::LABELS['de'];
        // Seit 2.139.2: Der Zahlteil bleibt normgerecht in Helvetica und schwarz, auch wenn der Beleg in Atkinson gesetzt ist
        // (Swiss Implementation Guidelines QR-bill: Arial, Frutiger, Helvetica oder Liberation Sans). BACKWARD COMPATIBILITY: Zahlteil unverändert.
        $prevMode = $pdf->qrMode(true);
        $top = 297.0 - 105.0;
        $cdtrLines = [$cdtr['name'], trim($cdtr['street'] . ' ' . $cdtr['nr']), trim($cdtr['zip'] . ' ' . $cdtr['city'])];
        $dbtrLines = $dbtr ? [$dbtr['name'], trim($dbtr['street'] . ' ' . $dbtr['nr']), trim($dbtr['zip'] . ' ' . $dbtr['city'])] : [];
        $refShown = self::formatReference($refType, $ref);
        $amt = number_format($amountCents / 100, 2, '.', ' ');

        // Trennlinien (gestrichelt) mit Hinweis
        $pdf->line(0, $top, 210, $top, 0.2, [0, 0, 0], [1.2, 1.2]);
        $pdf->line(62, $top, 62, 297, 0.2, [0, 0, 0], [1.2, 1.2]);

        // ---- Empfangsschein (links, 62 mm breit, Rand 5 mm)
        $x = 5.0; $y = $top + 10.0;
        $pdf->text($x, $y, $L['receipt'], 11, true);
        $y += 6.0;
        $y = self::block($pdf, $x, $y, $L['account'], array_merge([self::formatIban($iban)], $cdtrLines), 6, 8, 3.4);
        if ($refShown !== '') $y = self::block($pdf, $x, $y, $L['ref'], [$refShown], 6, 8, 3.4);
        $y = self::block($pdf, $x, $y, $dbtr ? $L['payer'] : $L['payer'], $dbtrLines ?: [''], 6, 8, 3.4);
        // Währung und Betrag (unten im Empfangsschein)
        $by = 297.0 - 22.0 - 5.0;
        $pdf->text($x, $by, $L['cur'], 6, true);
        $pdf->text($x + 14, $by, $L['amt'], 6, true);
        $pdf->text($x, $by + 4.2, 'CHF', 8);
        $pdf->text($x + 14, $by + 4.2, $amt, 8);
        $pdf->text(57, $by + 10.0, $L['point'], 6, true, 'r');

        // ---- Zahlteil (rechts)
        $px = 67.0; $y = $top + 10.0;
        $pdf->text($px, $y, $L['payment'], 11, true);
        // QR-Code 46 × 46 mm bei y = 17 mm unter Oberkante des Zahlteils
        $qx = $px; $qy = $top + 17.0;
        $qr = QrCode::encode(self::payload($iban, $cdtr, $amountCents, $dbtr, $refType, $ref, $message));
        $pdf->rect($qx - 5, $qy - 5, 56, 56, [1, 1, 1]);
        $pdf->qr($qr, $qx, $qy, 46.0);
        self::swissCross($pdf, $qx + 23 - 3.5, $qy + 23 - 3.5);
        // Währung/Betrag unter dem QR-Code
        $cy = $top + 17.0 + 46.0 + 9.0 - 2.0;
        $pdf->text($px, $cy, $L['cur'], 8, true);
        $pdf->text($px + 14, $cy, $L['amt'], 8, true);
        $pdf->text($px, $cy + 5.0, 'CHF', 10);
        $pdf->text($px + 14, $cy + 5.0, $amt, 10);

        // Rechte Spalte: Konto, Referenz, Zusatzinfo, Zahlbar durch (ab x = 118 mm)
        $rx = 118.0; $ry = $top + 10.0;
        $ry = self::block($pdf, $rx, $ry, $L['account'], array_merge([self::formatIban($iban)], $cdtrLines), 8, 10, 4.2);
        if ($refShown !== '') $ry = self::block($pdf, $rx, $ry, $L['ref'], [$refShown], 8, 10, 4.2);
        if ($message !== '') $ry = self::block($pdf, $rx, $ry, $L['info'], PdfWriter::wrap($message, 82, 10, false, true), 8, 10, 4.2);
        self::block($pdf, $rx, $ry, $L['payer'], $dbtrLines ?: [''], 8, 10, 4.2);
        $pdf->qrMode($prevMode);
    }

    /** Überschrift + Zeilen; liefert die nächste y-Position */
    private static function block(PdfWriter $pdf, float $x, float $y, string $head, array $lines, float $hPt, float $vPt, float $lh): float
    {
        $pdf->text($x, $y, $head, $hPt, true);
        $y += $lh + 0.6;
        foreach ($lines as $ln) { if ($ln === '') continue; $pdf->text($x, $y, $ln, $vPt); $y += $lh; }
        return $y + 2.6;
    }

    /** Schweizerkreuz 7 × 7 mm (Vorlage der SIX: Raster 19.8, weisser Rand, schwarzes Quadrat, weisses Kreuz) */
    private static function swissCross(PdfWriter $pdf, float $x, float $y): void
    {
        $u = 7.0 / 19.8;
        $pdf->rect($x, $y, 7.0, 7.0, [1, 1, 1]);
        $pdf->rect($x + 0.7 * $u, $y + 0.7 * $u, 18.5 * $u, 18.5 * $u, [0, 0, 0]);
        $pdf->rect($x + 8.3 * $u, $y + 4.0 * $u, 3.3 * $u, 11.0 * $u, [1, 1, 1]);
        $pdf->rect($x + 4.4 * $u, $y + 7.9 * $u, 11.0 * $u, 3.3 * $u, [1, 1, 1]);
    }
}
