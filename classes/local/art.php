<?php
// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

namespace local_retanipage_builder\local;

/**
 * Generates the seeded abstract artwork (Orbit, Grid, Waves, Blocks) used as image placeholders.
 *
 * Port of the generator in the page builder mockup, so the editor and live pages draw the same image.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class art {
    /** @var string[] Artwork kinds. */
    public const KINDS = ['Orbit', 'Grid', 'Waves', 'Blocks'];

    /** @var string[] Colourways. */
    public const COLORS = ['Lime', 'Ink', 'Sand'];

    /** @var array Palettes per colourway: background, a, b, c. */
    private const PALETTES = [
        'Lime' => ['#95BF47', '#111111', '#F4F3EF', '#6B6A64'],
        'Ink' => ['#111111', '#95BF47', '#F4F3EF', '#6B6A64'],
        'Sand' => ['#F4F3EF', '#111111', '#95BF47', '#DEDCD5'],
    ];

    /**
     * Normalise an artwork kind.
     *
     * @param string|null $kind
     * @return string
     */
    public static function kind(?string $kind): string {
        return in_array($kind, self::KINDS, true) ? $kind : 'Orbit';
    }

    /**
     * Normalise a colourway.
     *
     * @param string|null $color
     * @return string
     */
    public static function color(?string $color): string {
        return in_array($color, self::COLORS, true) ? $color : 'Lime';
    }

    /**
     * Normalise a seed.
     *
     * @param mixed $seed
     * @return int
     */
    public static function seed($seed): int {
        return max(1, min(60, (int) $seed ?: 1));
    }

    /**
     * Build the SVG markup.
     *
     * @param string|null $kind
     * @param string|null $color
     * @param mixed $seed
     * @return string
     */
    public static function svg(?string $kind, ?string $color, $seed): string {
        $kind = self::kind($kind);
        [$bg, $a, $b, $c] = self::PALETTES[self::color($color)];
        $x = ((self::seed($seed) * 7 + 3) * 9301 + 49297) % 233280;
        $r = function () use (&$x): float {
            $x = ($x * 9301 + 49297) % 233280;
            return $x / 233280;
        };
        $pick = fn(int $i): string => [$a, $b, $c][$i % 3];
        $n = fn(float $v): string => (string) round($v);
        $g = '';
        if ($kind === 'Orbit') {
            $cx = $n(420 + $r() * 360);
            $cy = $n(320 + $r() * 260);
            for ($i = 0; $i < 8; $i++) {
                $g .= '<circle cx="' . $cx . '" cy="' . $cy . '" r="' . (50 + $i * 72) . '" fill="none" stroke="' . $pick($i) .
                    '" stroke-width="' . ($i % 2 ? 3 : 16) . '"/>';
            }
            $g .= '<circle cx="' . $cx . '" cy="' . $cy . '" r="54" fill="' . $a . '"/>';
            for ($i = 0; $i < 9; $i++) {
                $g .= '<rect x="' . $n($r() * 1100) . '" y="' . $n($r() * 800) . '" width="' . $n(10 + $r() * 22) .
                    '" height="' . $n(10 + $r() * 22) . '" fill="' . $pick($i + 1) . '"/>';
            }
        } else if ($kind === 'Grid') {
            for ($yy = 0; $yy < 6; $yy++) {
                for ($xx = 0; $xx < 8; $xx++) {
                    $v = $r();
                    $px = $xx * 150;
                    $py = $yy * 150;
                    if ($v < .28) {
                        $g .= '<rect x="' . ($px + 15) . '" y="' . ($py + 15) . '" width="120" height="120" fill="' . $a . '"/>';
                    } else if ($v < .5) {
                        $g .= '<path d="M' . ($px + 15) . ' ' . ($py + 135) . 'V' . ($py + 15) . 'A120 120 0 0 1 ' . ($px + 135) .
                            ' ' . ($py + 135) . 'Z" fill="' . $b . '"/>';
                    } else if ($v < .66) {
                        $g .= '<circle cx="' . ($px + 75) . '" cy="' . ($py + 75) . '" r="48" fill="none" stroke="' . $c .
                            '" stroke-width="10"/>';
                    } else if ($v < .8) {
                        $g .= '<path d="M' . ($px + 15) . ' ' . ($py + 15) . 'L' . ($px + 135) . ' ' . ($py + 135) . 'M' .
                            ($px + 135) . ' ' . ($py + 15) . 'L' . ($px + 15) . ' ' . ($py + 135) . '" stroke="' . $a .
                            '" stroke-width="6"/>';
                    }
                }
            }
        } else if ($kind === 'Waves') {
            for ($i = 0; $i < 7; $i++) {
                $y = 150 + $i * 105;
                $amp = 60 + $r() * 130;
                $g .= '<path d="M0 ' . $y . 'Q300 ' . $n($y - $amp) . ' 600 ' . $y . 'T1200 ' . $y . 'V900H0Z" fill="' .
                    $pick($i) . '" opacity="' . ($i % 2 ? '.9' : '1') . '"/>';
            }
            $g .= '<circle cx="' . $n(200 + $r() * 800) . '" cy="' . $n(140 + $r() * 120) . '" r="90" fill="' . $b . '"/>';
        } else {
            for ($i = 0; $i < 6; $i++) {
                $g .= '<rect x="' . $n($r() * 900) . '" y="' . $n($r() * 650) . '" width="' . $n(180 + $r() * 340) .
                    '" height="' . $n(140 + $r() * 300) . '" fill="' . $pick($i) . '" opacity="' .
                    number_format(.78 + $r() * .22, 2) . '"/>';
            }
            $hx = 200 + $r() * 800;
            $g .= '<path d="M' . $n($hx - 160) . ' 760a160 160 0 0 1 320 0z" fill="' . $a . '"/><circle cx="' .
                $n($r() * 1000 + 100) . '" cy="' . $n($r() * 300 + 120) . '" r="70" fill="' . $b . '"/>';
        }
        return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900" preserveAspectRatio="xMidYMid slice">' .
            '<rect width="1200" height="900" fill="' . $bg . '"/>' . $g . '</svg>';
    }

    /**
     * Build a data URI for use in an img src.
     *
     * @param string|null $kind
     * @param string|null $color
     * @param mixed $seed
     * @return string
     */
    public static function data_uri(?string $kind, ?string $color, $seed): string {
        return 'data:image/svg+xml;base64,' . base64_encode(self::svg($kind, $color, $seed));
    }
}
