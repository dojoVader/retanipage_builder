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
 * Sanitisers for colours and custom CSS.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class css {
    /** @var string Patterns that are never allowed in custom CSS. */
    private const BLOCKED = '/@import|expression\s*\(|javascript\s*:|behavior\s*:|-moz-binding|url\s*\(/i';

    /**
     * Validate a CSS colour value. Returns '' when invalid.
     *
     * @param mixed $value
     * @return string
     */
    public static function color($value): string {
        $value = trim((string) $value);
        if (preg_match('/^(#[0-9a-fA-F]{3,8}|[a-zA-Z]{3,30}|(rgb|hsl)a?\([0-9.,%\s\/]+\))$/', $value)) {
            return $value;
        }
        return '';
    }

    /**
     * Clean a list of declarations for use inside a style attribute (block custom CSS).
     *
     * @param mixed $raw
     * @return string
     */
    public static function declarations($raw): string {
        $css = (string) $raw;
        $css = str_replace(['<', '>', '{', '}', '\\', '"'], '', $css);
        $css = preg_replace(self::BLOCKED, '', $css);
        $css = preg_replace('/[\r\n]+/', ' ', $css);
        return \core_text::substr(trim($css), 0, 4000);
    }

    /**
     * Clean a page level stylesheet so it cannot break out of its style element.
     *
     * @param mixed $raw
     * @return string
     */
    public static function stylesheet($raw): string {
        $css = (string) $raw;
        $css = str_replace(['<', '\\'], '', $css);
        $css = preg_replace(self::BLOCKED, '', $css);
        return \core_text::substr(trim($css), 0, 20000);
    }
}
