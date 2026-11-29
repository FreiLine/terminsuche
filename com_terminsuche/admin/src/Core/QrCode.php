<?php
/**
 * terminsuche – QR-Code-Erzeugung (ohne Fremdbibliothek), Byte-Modus, Fehlerkorrektur «M».
 * Wird für die QR-Rechnung (Schweizer Zahlteil) gebraucht. Das Verfahren folgt ISO/IEC 18004;
 * die Ausgabe wird in den Tests mit einem unabhängigen Dekoder gegengeprüft.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

\defined('_JEXEC') or \defined('TSU_STANDALONE') or die;

final class QrCode
{
    /** Fehlerkorrektur-Codewörter je Block und Blöcke, Stufe M, Version 1…40 (Index 0 unbenutzt) */
    private const ECC_PER_BLOCK = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28];
    private const NUM_BLOCKS    = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49];

    public readonly int $size;
    public readonly int $version;
    /** @var bool[][] [y][x] = dunkel */
    private array $m = [];
    /** @var bool[][] */
    private array $fn = [];

    private function __construct(int $version, array $dataCodewords)
    {
        $this->version = $version;
        $this->size = $version * 4 + 17;
        $this->m = array_fill(0, $this->size, array_fill(0, $this->size, false));
        $this->fn = $this->m;
        $this->drawFunctionPatterns();
        $all = $this->addEccAndInterleave($dataCodewords);
        $this->drawCodewords($all);
        // Beste Maske nach Strafpunkten
        $best = -1; $bestPen = PHP_INT_MAX;
        for ($mask = 0; $mask < 8; $mask++) {
            $this->applyMask($mask);
            $this->drawFormatBits($mask);
            $pen = $this->penalty();
            if ($pen < $bestPen) { $bestPen = $pen; $best = $mask; }
            $this->applyMask($mask); // XOR macht rückgängig
        }
        $this->applyMask($best);
        $this->drawFormatBits($best);
    }

    /** Kodiert Text (UTF-8) im Byte-Modus mit Stufe M. */
    public static function encode(string $text): self
    {
        $data = array_values(unpack('C*', $text) ?: []);
        for ($ver = 1; $ver <= 40; $ver++) {
            $cap = self::dataCodewords($ver) * 8;
            $ccBits = $ver <= 9 ? 8 : 16;
            $used = 4 + $ccBits + \count($data) * 8;
            if ($used > $cap) continue;
            $bits = [];
            self::put($bits, 0b0100, 4);
            self::put($bits, \count($data), $ccBits);
            foreach ($data as $b) self::put($bits, $b, 8);
            self::put($bits, 0, min(4, $cap - \count($bits)));
            self::put($bits, 0, (8 - \count($bits) % 8) % 8);
            for ($pad = 0xEC; \count($bits) < $cap; $pad ^= 0xEC ^ 0x11) self::put($bits, $pad, 8);
            $cw = array_fill(0, intdiv(\count($bits), 8), 0);
            foreach ($bits as $i => $b) $cw[$i >> 3] |= $b << (7 - ($i & 7));
            return new self($ver, $cw);
        }
        throw new \InvalidArgumentException('QR-Daten zu lang');
    }

    public function dark(int $x, int $y): bool { return $x >= 0 && $y >= 0 && $x < $this->size && $y < $this->size && $this->m[$y][$x]; }

    // ---------------------------------------------------------------- Aufbau
    private static function put(array &$bits, int $val, int $len): void
    {
        for ($i = $len - 1; $i >= 0; $i--) $bits[] = ($val >> $i) & 1;
    }

    private static function rawModules(int $v): int
    {
        $r = (16 * $v + 128) * $v + 64;
        if ($v >= 2) { $n = intdiv($v, 7) + 2; $r -= (25 * $n - 10) * $n - 55; if ($v >= 7) $r -= 36; }
        return $r;
    }

    private static function dataCodewords(int $v): int
    {
        return intdiv(self::rawModules($v), 8) - self::ECC_PER_BLOCK[$v] * self::NUM_BLOCKS[$v];
    }

    private function set(int $x, int $y, bool $dark): void { $this->m[$y][$x] = $dark; $this->fn[$y][$x] = true; }

    private function drawFunctionPatterns(): void
    {
        $n = $this->size;
        for ($i = 0; $i < $n; $i++) { $this->set(6, $i, $i % 2 === 0); $this->set($i, 6, $i % 2 === 0); }
        $this->finder(3, 3); $this->finder($n - 4, 3); $this->finder(3, $n - 4);
        $pos = $this->alignPositions(); $k = \count($pos);
        for ($i = 0; $i < $k; $i++) for ($j = 0; $j < $k; $j++) {
            if (($i === 0 && $j === 0) || ($i === 0 && $j === $k - 1) || ($i === $k - 1 && $j === 0)) continue;
            $this->alignment($pos[$i], $pos[$j]);
        }
        $this->drawFormatBits(0);
        $this->drawVersion();
    }

    private function finder(int $cx, int $cy): void
    {
        for ($dy = -4; $dy <= 4; $dy++) for ($dx = -4; $dx <= 4; $dx++) {
            $d = max(abs($dx), abs($dy)); $x = $cx + $dx; $y = $cy + $dy;
            if ($x >= 0 && $x < $this->size && $y >= 0 && $y < $this->size) $this->set($x, $y, $d !== 2 && $d !== 4);
        }
    }

    private function alignment(int $cx, int $cy): void
    {
        for ($dy = -2; $dy <= 2; $dy++) for ($dx = -2; $dx <= 2; $dx++) $this->set($cx + $dx, $cy + $dy, max(abs($dx), abs($dy)) !== 1);
    }

    private function alignPositions(): array
    {
        if ($this->version === 1) return [];
        $n = intdiv($this->version, 7) + 2;
        $step = $this->version === 32 ? 26 : intdiv($this->version * 4 + $n * 2 + 1, $n * 2 - 2) * 2;
        $r = [6];
        for ($p = $this->size - 7; \count($r) < $n; $p -= $step) array_splice($r, 1, 0, [$p]);
        return $r;
    }

    private function drawFormatBits(int $mask): void
    {
        $data = (0 << 3) | $mask; // Stufe M = 00
        $rem = $data;
        for ($i = 0; $i < 10; $i++) $rem = ($rem << 1) ^ (($rem >> 9) * 0x537);
        $bits = (($data << 10) | $rem) ^ 0x5412;
        $b = static fn (int $i): bool => (($bits >> $i) & 1) === 1;
        $n = $this->size;
        for ($i = 0; $i <= 5; $i++) $this->set(8, $i, $b($i));
        $this->set(8, 7, $b(6)); $this->set(8, 8, $b(7)); $this->set(7, 8, $b(8));
        for ($i = 9; $i < 15; $i++) $this->set(14 - $i, 8, $b($i));
        for ($i = 0; $i < 8; $i++) $this->set($n - 1 - $i, 8, $b($i));
        for ($i = 8; $i < 15; $i++) $this->set(8, $n - 15 + $i, $b($i));
        $this->set(8, $n - 8, true);
    }

    private function drawVersion(): void
    {
        if ($this->version < 7) return;
        $rem = $this->version;
        for ($i = 0; $i < 12; $i++) $rem = ($rem << 1) ^ (($rem >> 11) * 0x1F25);
        $bits = ($this->version << 12) | $rem;
        for ($i = 0; $i < 18; $i++) {
            $bit = (($bits >> $i) & 1) === 1;
            $a = $this->size - 11 + $i % 3; $b = intdiv($i, 3);
            $this->set($a, $b, $bit); $this->set($b, $a, $bit);
        }
    }

    // ---------------------------------------------------------------- Reed-Solomon
    private static function gfMul(int $x, int $y): int
    {
        $z = 0;
        for ($i = 7; $i >= 0; $i--) { $z = ($z << 1) ^ (($z >> 7) * 0x11D); $z ^= (($y >> $i) & 1) * $x; }
        return $z;
    }

    private static function rsDivisor(int $degree): array
    {
        $r = array_fill(0, $degree, 0); $r[$degree - 1] = 1; $root = 1;
        for ($i = 0; $i < $degree; $i++) {
            for ($j = 0; $j < $degree; $j++) {
                $r[$j] = self::gfMul($r[$j], $root);
                if ($j + 1 < $degree) $r[$j] ^= $r[$j + 1];
            }
            $root = self::gfMul($root, 0x02);
        }
        return $r;
    }

    private static function rsRemainder(array $data, array $div): array
    {
        $res = array_fill(0, \count($div), 0);
        foreach ($data as $b) {
            $f = $b ^ array_shift($res); $res[] = 0;
            foreach ($div as $i => $c) $res[$i] ^= self::gfMul($c, $f);
        }
        return $res;
    }

    private function addEccAndInterleave(array $data): array
    {
        $v = $this->version; $nb = self::NUM_BLOCKS[$v]; $eb = self::ECC_PER_BLOCK[$v];
        $raw = intdiv(self::rawModules($v), 8);
        $short = $nb - $raw % $nb; $shortLen = intdiv($raw, $nb);
        $div = self::rsDivisor($eb);
        $blocks = []; $k = 0;
        for ($i = 0; $i < $nb; $i++) {
            $len = $shortLen - $eb + ($i < $short ? 0 : 1);
            $dat = \array_slice($data, $k, $len); $k += $len;
            $ecc = self::rsRemainder($dat, $div);
            if ($i < $short) $dat[] = 0; // Platzhalter, wird beim Verschachteln übersprungen
            $blocks[] = array_merge($dat, $ecc);
        }
        $out = [];
        for ($i = 0; $i < \count($blocks[0]); $i++) {
            foreach ($blocks as $j => $blk) if ($i !== $shortLen - $eb || $j >= $short) $out[] = $blk[$i];
        }
        return $out;
    }

    private function drawCodewords(array $data): void
    {
        $i = 0; $n = $this->size; $total = \count($data) * 8;
        for ($right = $n - 1; $right >= 1; $right -= 2) {
            if ($right === 6) $right = 5;
            for ($vert = 0; $vert < $n; $vert++) {
                for ($j = 0; $j < 2; $j++) {
                    $x = $right - $j; $up = (($right + 1) & 2) === 0; $y = $up ? $n - 1 - $vert : $vert;
                    if (!$this->fn[$y][$x] && $i < $total) { $this->m[$y][$x] = (($data[$i >> 3] >> (7 - ($i & 7))) & 1) === 1; $i++; }
                }
            }
        }
    }

    private function applyMask(int $mask): void
    {
        for ($y = 0; $y < $this->size; $y++) for ($x = 0; $x < $this->size; $x++) {
            $inv = match ($mask) {
                0 => ($x + $y) % 2 === 0, 1 => $y % 2 === 0, 2 => $x % 3 === 0, 3 => ($x + $y) % 3 === 0,
                4 => (intdiv($x, 3) + intdiv($y, 2)) % 2 === 0, 5 => $x * $y % 2 + $x * $y % 3 === 0,
                6 => ($x * $y % 2 + $x * $y % 3) % 2 === 0, default => (($x + $y) % 2 + $x * $y % 3) % 2 === 0,
            };
            if (!$this->fn[$y][$x] && $inv) $this->m[$y][$x] = !$this->m[$y][$x];
        }
    }

    private function penalty(): int
    {
        $n = $this->size; $p = 0;
        // Zeilen und Spalten: Läufe ≥ 5 und Suchmuster
        foreach ([false, true] as $col) {
            for ($a = 0; $a < $n; $a++) {
                $run = 1; $str = '';
                for ($b = 0; $b < $n; $b++) {
                    $c = $col ? $this->m[$b][$a] : $this->m[$a][$b];
                    $str .= $c ? '1' : '0';
                    if ($b > 0) {
                        $prev = $col ? $this->m[$b - 1][$a] : $this->m[$a][$b - 1];
                        if ($c === $prev) { $run++; if ($run === 5) $p += 3; elseif ($run > 5) $p++; } else $run = 1;
                    }
                }
                $p += 40 * (substr_count($str, '10111010000') + substr_count($str, '00001011101'));
            }
        }
        for ($y = 0; $y < $n - 1; $y++) for ($x = 0; $x < $n - 1; $x++) {
            $c = $this->m[$y][$x];
            if ($c === $this->m[$y][$x + 1] && $c === $this->m[$y + 1][$x] && $c === $this->m[$y + 1][$x + 1]) $p += 3;
        }
        $dark = 0; foreach ($this->m as $row) foreach ($row as $c) if ($c) $dark++;
        $k = (int) (ceil(abs($dark * 20 - $n * $n * 10) / ($n * $n)) - 1);
        return $p + max(0, $k) * 10;
    }
}
