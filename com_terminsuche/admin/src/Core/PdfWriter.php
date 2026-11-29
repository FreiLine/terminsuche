<?php
/**
 * terminsuche – minimaler PDF-Schreiber (ohne Fremdbibliothek) für Rechnungen.
 * Standardschrift Helvetica (normal/fett, WinAnsi), Linien, Rechtecke, Polygone.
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

    public static function width(string $s, float $pt, bool $bold = false): float
    {
        $t = $bold ? self::WB : self::WN; $w = 0;
        foreach (str_split(self::enc($s)) as $ch) {
            $c = \ord($ch);
            $w += $c >= 32 && $c <= 126 ? $t[$c - 32] : 556;
        }
        return $w * $pt / 1000 / self::MM; // mm
    }

    /** Text mit Grundlinie bei y. align: l, r, c (x = linker/rechter Rand bzw. Mitte) */
    public function text(float $x, float $y, string $s, float $pt = 10, bool $bold = false, string $align = 'l', array $rgb = [0, 0, 0]): void
    {
        if ($s === '') return;
        if ($align !== 'l') { $w = self::width($s, $pt, $bold); $x -= $align === 'r' ? $w : $w / 2; }
        $e = str_replace(['\\', '(', ')', "\r"], ['\\\\', '\\(', '\\)', ''], self::enc($s));
        $this->cur .= \sprintf("%s rg BT /%s %s Tf %s %s Td (%s) Tj ET\n", self::rgb($rgb), $bold ? 'F2' : 'F1', self::n($pt), $this->px($x), $this->py($y), $e);
    }

    /** Umbricht Text auf maximale Breite (mm); liefert Zeilen */
    public static function wrap(string $s, float $maxMm, float $pt, bool $bold = false): array
    {
        $lines = [];
        foreach (preg_split('/\R/', $s) as $para) {
            $line = '';
            foreach (preg_split('/\s+/', trim($para)) as $word) {
                $try = $line === '' ? $word : $line . ' ' . $word;
                if ($line !== '' && self::width($try, $pt, $bold) > $maxMm) { $lines[] = $line; $line = $word; } else $line = $try;
            }
            $lines[] = $line;
        }
        return $lines;
    }

    public function rect(float $x, float $y, float $w, float $h, array $fill = [0, 0, 0]): void
    {
        $this->cur .= \sprintf("%s rg %s %s %s %s re f\n", self::rgb($fill), $this->px($x), $this->py($y + $h), $this->px($w), $this->px($h));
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
        foreach ($pages as $i => $content) {
            $pid = $n++; $cid = $n++;
            $kids[] = "$pid 0 R";
            $xo = $this->img ? ' /XObject << /Im1 ' . (5 + 2 * \count($pages)) . ' 0 R >>' : '';
            $objs[$pid] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' . self::n(self::W * self::MM) . ' ' . self::n(self::H * self::MM) . '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>' . $xo . ' >> /Contents ' . $cid . ' 0 R >>';
            $objs[$cid] = "<< /Length " . \strlen($content) . " >>\nstream\n" . $content . "endstream";
        }
        $objs[2] = '<< /Type /Pages /Kids [' . implode(' ', $kids) . '] /Count ' . \count($kids) . ' >>';
        if ($this->img) $objs[$n] = '<< /Type /XObject /Subtype /Image /Width ' . $this->img[1] . ' /Height ' . $this->img[1] . ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /Length ' . \strlen($this->img[0]) . " >>\nstream\n" . $this->img[0] . "\nendstream";
        $objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
        $objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
        ksort($objs);
        $out = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n"; $off = [];
        foreach ($objs as $id => $body) { $off[$id] = \strlen($out); $out .= "$id 0 obj\n$body\nendobj\n"; }
        $x = \strlen($out); $cnt = max(array_keys($objs)) + 1;
        $out .= "xref\n0 $cnt\n0000000000 65535 f \n";
        for ($i = 1; $i < $cnt; $i++) $out .= \sprintf("%010d 00000 n \n", $off[$i]);
        return $out . "trailer\n<< /Size $cnt /Root 1 0 R >>\nstartxref\n$x\n%%EOF\n";
    }
}
