<?php
/**
 * terminsuche – minimaler PDF-Schreiber (ohne Fremdbibliothek) für Rechnungen.
 * Standardschrift Helvetica (normal/fett, WinAnsi), Linien, Rechtecke, Polygone.
 * Seit 2.139.2 (Design-System 2.132): Textschrift Atkinson Hyperlegible 400/700, als TrueType eingebettet (admin/fonts, OFL 1.1).
 * BACKWARD COMPATIBILITY: Fehlen die Schriftdateien oder enthält ein Text ein Zeichen, das Atkinson nicht kennt (z. B. Š, ž, †),
 * wird dieser Text wie bisher in Helvetica gesetzt. Der QR-Zahlteil bleibt immer Helvetica und schwarz (Vorgabe der
 * «Swiss Implementation Guidelines QR-bill»: Arial, Frutiger, Helvetica oder Liberation Sans), siehe qrMode().
 * Koordinaten in Millimetern, Ursprung oben links.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

final class PdfWriter
{
    public const W = 210.0;
    public const H = 297.0;
    private const MM = 72 / 25.4;

    /** Zeichenbreiten Helvetica (Codes 32…126, Einheiten pro 1000 em) */
    private const WN = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
    private const WB = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584];

    /** Atkinson Hyperlegible 400: Breiten (1/1000 em) für Windows-1252-Codes 32…255; -1 = Zeichen fehlt in der Schrift */
    public const W400 = [280, 281, 301, 655, 594, 927, 705, 160, 300, 300, 433, 602, 205, 368, 205, 377, 648, 402, 549, 574, 614, 583, 598, 510, 615, 598, 205, 205, 553, 602, 553, 520, 780, 626, 619, 656, 673, 567, 548, 710, 690, 414, 510, 627, 539, 820, 689, 727, 601, 753, 618, 596, 558, 690, 589, 840, 623, 595, 607, 315, 377, 315, 552, 396, 268, 526, 566, 500, 564, 539, 311, 560, 546, 278, 254, 490, 239, 841, 546, 552, 566, 576, 340, 471, 324, 536, 441, 654, 461, 429, 460, 319, 233, 319, 555, -1, 664, -1, 235, -1, 398, 696, -1, -1, 429, -1, -1, 353, 1052, -1, -1, -1, -1, 235, 235, 398, 398, 438, 480, 800, 435, 848, -1, 353, 927, -1, -1, -1, 280, 281, 500, 586, 580, 595, 233, 530, 425, 798, 371, 562, 602, 348, 798, 382, 352, 579, 382, 383, 268, 555, 508, 235, 291, 256, 381, 562, 826, 812, 868, 520, 626, 626, 626, 626, 626, 626, 998, 656, 567, 567, 567, 567, 414, 414, 414, 414, 712, 689, 727, 727, 727, 727, 727, 528, 727, 690, 690, 690, 690, 595, 576, 597, 526, 526, 526, 526, 526, 526, 874, 500, 539, 539, 539, 539, 278, 278, 278, 278, 567, 546, 552, 552, 552, 552, 552, 602, 552, 536, 536, 536, 536, 429, 566, 429];
    /** Atkinson Hyperlegible 700: Breiten (1/1000 em) für Windows-1252-Codes 32…255; -1 = Zeichen fehlt in der Schrift */
    public const W700 = [320, 283, 410, 783, 619, 977, 702, 222, 366, 366, 434, 618, 243, 374, 243, 442, 652, 448, 586, 605, 626, 612, 632, 543, 625, 561, 243, 243, 573, 618, 573, 614, 754, 690, 639, 673, 686, 580, 544, 719, 679, 458, 560, 659, 537, 842, 700, 764, 626, 781, 654, 619, 617, 663, 656, 883, 699, 687, 621, 333, 442, 333, 589, 430, 314, 553, 596, 520, 596, 566, 367, 597, 572, 315, 259, 567, 314, 886, 572, 573, 596, 601, 372, 534, 379, 570, 526, 723, 533, 518, 516, 370, 234, 370, 533, -1, 673, -1, 277, -1, 498, 803, -1, -1, 467, -1, -1, 404, 1061, -1, -1, -1, -1, 277, 277, 498, 498, 438, 508, 842, 444, 935, -1, 404, 937, -1, -1, -1, 320, 283, 520, 617, 596, 687, 216, 578, 452, 798, 395, 669, 618, 350, 798, 405, 404, 618, 407, 413, 314, 591, 515, 301, 321, 291, 409, 669, 853, 856, 959, 614, 690, 690, 690, 690, 690, 690, 1016, 673, 580, 580, 580, 580, 458, 458, 458, 458, 773, 700, 764, 764, 764, 764, 764, 539, 763, 663, 663, 663, 663, 687, 615, 621, 553, 553, 553, 553, 553, 553, 883, 520, 566, 566, 566, 566, 301, 301, 301, 301, 589, 572, 573, 573, 573, 573, 573, 594, 573, 570, 570, 570, 570, 518, 596, 518];

    /** Seit 2.139.2: Satz der Textschrift: 'atk' = Atkinson (wenn vorhanden), 'helv' = Helvetica (QR-Zahlteil) */
    private string $face = 'atk';
    /** Seit 2.139.2: Standard-Textfarbe (Design-System: Tinte #1A1730); null = schwarz wie bisher */
    public ?array $ink = null;
    /** @var array<string,bool> seit 2.139.2: verwendete Atkinson-Schnitte ('400'/'700') – nur diese werden eingebettet */
    private array $usedAtk = [];
    private ?array $inkSaved = null;
    private static ?bool $fontsOk = null;

    /** @var string[] Inhalte der Seiten */
    private array $pages = [];
    private string $cur = '';
    /** @var array{0:string,1:int}|null Bild (zlib-komprimierte RGB-Daten, Pixelbreite = -höhe), seit 2.89.18 für das Logo der Belege */
    private ?array $img = null;

    public function __construct() { $this->addPage(); }

    public function addPage(): void
    {
        if ($this->cur !== '' || $this->pages) $this->pages[] = $this->cur;
        $this->cur = '';
    }

    private static function n(float $v): string { return rtrim(rtrim(number_format($v, 3, '.', ''), '0'), '.') ?: '0'; }
    private function px(float $mm): string { return self::n($mm * self::MM); }
    private function py(float $mm): string { return self::n((self::H - $mm) * self::MM); }

    /** UTF-8 → Windows-1252 (nicht darstellbare Zeichen werden vereinfacht) */
    public static function enc(string $s): string
    {
        $r = @iconv('UTF-8', 'Windows-1252//TRANSLIT//IGNORE', $s);
        return $r === false ? preg_replace('/[^\x20-\x7E]/', '?', $s) : $r;
    }

    /** Seit 2.139.2: Verzeichnis der eingebetteten Schriften (admin/fonts) */
    private static function fontFile(bool $bold): string
    {
        return \dirname(__DIR__, 2) . '/fonts/atkinson-' . ($bold ? '700' : '400') . '.ttf';
    }

    /** Seit 2.139.2: Sind beide Atkinson-Dateien lesbar? (einmal je Anfrage geprüft) */
    public static function fontsOk(): bool
    {
        return self::$fontsOk ??= (is_readable(self::fontFile(false)) && is_readable(self::fontFile(true)));
    }

    /** Seit 2.139.2: Kann der (Windows-1252-)Text vollständig in Atkinson gesetzt werden? */
    private static function atkOk(string $enc, bool $bold): bool
    {
        if (!self::fontsOk()) return false;
        $t = $bold ? self::W700 : self::W400;
        foreach (str_split($enc) as $ch) { $c = \ord($ch); if ($c < 32 || $t[$c - 32] < 0) return false; }
        return true;
    }

    /** Breite in mm. $helv = immer Helvetica (QR-Zahlteil); sonst Atkinson, wenn der Text darin vollständig darstellbar ist (seit 2.139.2). */
    public static function width(string $s, float $pt, bool $bold = false, bool $helv = false): float
    {
        $e = self::enc($s); $w = 0;
        if (!$helv && $e !== '' && self::atkOk($e, $bold)) {
            $t = $bold ? self::W700 : self::W400;
            foreach (str_split($e) as $ch) $w += $t[\ord($ch) - 32];
            return $w * $pt / 1000 / self::MM;
        }
        $t = $bold ? self::WB : self::WN;
        foreach (str_split($e) as $ch) {
            $c = \ord($ch);
            $w += $c >= 32 && $c <= 126 ? $t[$c - 32] : 556;
        }
        return $w * $pt / 1000 / self::MM; // mm
    }

    /**
     * Seit 2.139.2: QR-Zahlteil-Modus ein/aus – Helvetica und schwarze Standardfarbe (normgerecht). Liefert den bisherigen Zustand
     * zum Zurücksetzen: $prev = $pdf->qrMode(true); … $pdf->qrMode($prev);
     */
    public function qrMode(bool $on): bool
    {
        $prev = $this->face === 'helv';
        if ($on && !$prev) { $this->inkSaved = $this->ink; $this->ink = null; }
        if (!$on && $prev) { $this->ink = $this->inkSaved; }
        $this->face = $on ? 'helv' : 'atk';
        return $prev;
    }

    /** Text mit Grundlinie bei y. align: l, r, c (x = linker/rechter Rand bzw. Mitte) */
    public function text(float $x, float $y, string $s, float $pt = 10, bool $bold = false, string $align = 'l', ?array $rgb = null): void
    {
        if ($s === '') return;
        $rgb ??= $this->ink ?? [0, 0, 0]; // seit 2.139.2: Standardfarbe einstellbar (bisher fest schwarz)
        $helv = $this->face === 'helv';
        if ($align !== 'l') { $w = self::width($s, $pt, $bold, $helv); $x -= $align === 'r' ? $w : $w / 2; }
        $raw = self::enc($s);
        $atk = !$helv && self::atkOk($raw, $bold);
        if ($atk) $this->usedAtk[$bold ? '700' : '400'] = true;
        $e = str_replace(['\\', '(', ')', "\r"], ['\\\\', '\\(', '\\)', ''], $raw);
        $this->cur .= \sprintf("%s rg BT /%s %s Tf %s %s Td (%s) Tj ET\n", self::rgb($rgb), $atk ? ($bold ? 'F4' : 'F3') : ($bold ? 'F2' : 'F1'), self::n($pt), $this->px($x), $this->py($y), $e);
    }

    /** Umbricht Text auf maximale Breite (mm); liefert Zeilen */
    public static function wrap(string $s, float $maxMm, float $pt, bool $bold = false, bool $helv = false): array
    {
        $lines = [];
        foreach (preg_split('/\R/', $s) as $para) {
            $line = '';
            foreach (preg_split('/\s+/', trim($para)) as $word) {
                $try = $line === '' ? $word : $line . ' ' . $word;
                if ($line !== '' && self::width($try, $pt, $bold, $helv) > $maxMm) { $lines[] = $line; $line = $word; } else $line = $try;
            }
            $lines[] = $line;
        }
        return $lines;
    }

    public function rect(float $x, float $y, float $w, float $h, array $fill = [0, 0, 0]): void
    {
        $this->cur .= \sprintf("%s rg %s %s %s %s re f\n", self::rgb($fill), $this->px($x), $this->py($y + $h), $this->px($w), $this->px($h));
    }

    /** Seit 2.139.2: gefülltes Rechteck mit runden Ecken (Radius in mm; Design-System 6/10 px) */
    public function roundRect(float $x, float $y, float $w, float $h, float $r, array $fill = [0, 0, 0]): void
    {
        $r = max(0.0, min($r, $w / 2, $h / 2));
        if ($r <= 0) { $this->rect($x, $y, $w, $h, $fill); return; }
        $k = 0.5523 * $r; $x2 = $x + $w; $y2 = $y + $h;
        $P = fn (float $a, float $b): string => $this->px($a) . ' ' . $this->py($b);
        $this->cur .= self::rgb($fill) . ' rg ' . $P($x + $r, $y) . ' m ' . $P($x2 - $r, $y) . ' l '
            . $P($x2 - $r + $k, $y) . ' ' . $P($x2, $y + $r - $k) . ' ' . $P($x2, $y + $r) . ' c '
            . $P($x2, $y2 - $r) . ' l ' . $P($x2, $y2 - $r + $k) . ' ' . $P($x2 - $r + $k, $y2) . ' ' . $P($x2 - $r, $y2) . ' c '
            . $P($x + $r, $y2) . ' l ' . $P($x + $r - $k, $y2) . ' ' . $P($x, $y2 - $r + $k) . ' ' . $P($x, $y2 - $r) . ' c '
            . $P($x, $y + $r) . ' l ' . $P($x, $y + $r - $k) . ' ' . $P($x + $r - $k, $y) . ' ' . $P($x + $r, $y) . " c h f\n";
    }

    public function line(float $x1, float $y1, float $x2, float $y2, float $wMm = 0.2, array $rgb = [0, 0, 0], ?array $dash = null): void
    {
        $d = $dash ? '[' . implode(' ', array_map(fn ($v) => self::n($v * self::MM), $dash)) . '] 0 d ' : '[] 0 d ';
        $this->cur .= \sprintf("%s RG %s w %s%s %s m %s %s l S\n", self::rgb($rgb), self::n($wMm * self::MM), $d, $this->px($x1), $this->py($y1), $this->px($x2), $this->py($y2));
    }

    /** Gefülltes Polygon */
    public function polygon(array $pts, array $fill = [0, 0, 0]): void
    {
        $p = '';
        foreach ($pts as $i => [$x, $y]) $p .= $this->px($x) . ' ' . $this->py($y) . ($i === 0 ? ' m ' : ' l ');
        $this->cur .= self::rgb($fill) . ' rg ' . $p . "h f\n";
    }

    private static function rgb(array $c): string { return self::n($c[0]) . ' ' . self::n($c[1]) . ' ' . self::n($c[2]); }

    /** Seit 2.89.18: quadratisches RGB-Bild (zlib-komprimiert, 8 Bit) an Position x/y (oben links) in der Kantenlänge $sizeMm; ein Bild je Dokument genügt (Logo). */
    public function image(string $zlibRgb, int $px, float $x, float $y, float $sizeMm): void
    {
        $this->img = [$zlibRgb, $px];
        $this->cur .= 'q ' . self::n($sizeMm * self::MM) . ' 0 0 ' . self::n($sizeMm * self::MM) . ' ' . $this->px($x) . ' ' . $this->py($y + $sizeMm) . " cm /Im1 Do Q\n";
    }

    /** QR-Code als Rechtecke (Moduleinheit in mm) */
    public function qr(QrCode $q, float $x, float $y, float $sizeMm): void
    {
        $u = $sizeMm / $q->size;
        for ($r = 0; $r < $q->size; $r++) {
            $c = 0;
            while ($c < $q->size) {
                if (!$q->dark($c, $r)) { $c++; continue; }
                $s = $c; while ($c < $q->size && $q->dark($c, $r)) $c++;
                // kleine Überlappung vermeidet feine Lücken beim Rendern
                $this->rect($x + $s * $u, $y + $r * $u, ($c - $s) * $u + 0.02, $u + 0.02);
            }
        }
    }

    public function output(): string
    {
        $pages = $this->pages; $pages[] = $this->cur;
        $objs = [];
        $objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
        $kids = []; $n = 5;
        // Seit 2.139.2: Atkinson-Schnitte (je Schrift, Beschreibung, Datei) nach Seiten und Bild nummeriert
        $fid = 5 + 2 * \count($pages) + ($this->img ? 1 : 0); $atk = []; $fres = '';
        foreach (['400' => 'F3', '700' => 'F4'] as $wt => $tag) {
            if (empty($this->usedAtk[$wt])) continue;
            $atk[$wt] = $fid; $fres .= " /$tag $fid 0 R"; $fid += 3;
        }
        foreach ($pages as $i => $content) {
            $pid = $n++; $cid = $n++;
            $kids[] = "$pid 0 R";
            $xo = $this->img ? ' /XObject << /Im1 ' . (5 + 2 * \count($pages)) . ' 0 R >>' : '';
            $objs[$pid] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' . self::n(self::W * self::MM) . ' ' . self::n(self::H * self::MM) . '] /Resources << /Font << /F1 3 0 R /F2 4 0 R' . $fres . ' >>' . $xo . ' >> /Contents ' . $cid . ' 0 R >>';
            $objs[$cid] = "<< /Length " . \strlen($content) . " >>\nstream\n" . $content . "endstream";
        }
        $objs[2] = '<< /Type /Pages /Kids [' . implode(' ', $kids) . '] /Count ' . \count($kids) . ' >>';
        if ($this->img) $objs[$n] = '<< /Type /XObject /Subtype /Image /Width ' . $this->img[1] . ' /Height ' . $this->img[1] . ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /Length ' . \strlen($this->img[0]) . " >>\nstream\n" . $this->img[0] . "\nendstream";
        $objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
        $objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
        foreach ($atk as $wt => $id) {
            $bold = (string) $wt === '700'; // Array-Schlüssel '700' wird in PHP zur Zahl
            $name = $bold ? 'AtkinsonHyperlegible-Bold' : 'AtkinsonHyperlegible-Regular';
            $ws = array_map(static fn (int $v): int => max(0, $v), $bold ? self::W700 : self::W400);
            $ttf = (string) file_get_contents(self::fontFile($bold));
            $z = (string) gzcompress($ttf, 9);
            $objs[$id] = '<< /Type /Font /Subtype /TrueType /BaseFont /' . $name . ' /FirstChar 32 /LastChar 255 /Widths [' . implode(' ', $ws) . '] /Encoding /WinAnsiEncoding /FontDescriptor ' . ($id + 1) . ' 0 R >>';
            $objs[$id + 1] = '<< /Type /FontDescriptor /FontName /' . $name . ' /Flags 32 /FontBBox [' . ($bold ? '-70 -251 1382 926' : '-58 -250 1290 888') . '] /ItalicAngle 0 /Ascent 950 /Descent -290 /CapHeight 668 /StemV ' . ($bold ? 140 : 80) . ' /FontWeight ' . $wt . ' /FontFile2 ' . ($id + 2) . ' 0 R >>';
            $objs[$id + 2] = '<< /Length ' . \strlen($z) . ' /Length1 ' . \strlen($ttf) . " /Filter /FlateDecode >>\nstream\n" . $z . "\nendstream";
        }
        ksort($objs);
        $out = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n"; $off = [];
        foreach ($objs as $id => $body) { $off[$id] = \strlen($out); $out .= "$id 0 obj\n$body\nendobj\n"; }
        $x = \strlen($out); $cnt = max(array_keys($objs)) + 1;
        $out .= "xref\n0 $cnt\n0000000000 65535 f \n";
        for ($i = 1; $i < $cnt; $i++) $out .= \sprintf("%010d 00000 n \n", $off[$i]);
        return $out . "trailer\n<< /Size $cnt /Root 1 0 R >>\nstartxref\n$x\n%%EOF\n";
    }
}
