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

use local_retanipage_builder\hook\register_features;

/**
 * Optional features. Code asks feature::enabled('megamenu') and never checks which plugin switched it on.
 *
 * Names understood by this plugin:
 * - customcss: custom CSS per block and per page.
 * - revisions: revision history and restore in the builder.
 * - importexport: JSON and CSV import and export of pages.
 * - audience: restrict pages to roles, cohorts and guests.
 * - megamenu: mega menu panels on top-level menu items.
 * - multimenu: more than one site menu.
 *
 * Switching a feature off only hides its editing tools. Rules already stored (for example a page restricted to a
 * cohort) are still enforced, so removing an add-on never opens up a restricted page.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
final class feature {
    /** @var string[] Names this plugin understands. */
    public const NAMES = ['customcss', 'revisions', 'importexport', 'audience', 'megamenu', 'multimenu'];

    /** @var bool[]|null Request cache. */
    private static ?array $enabled = null;

    /**
     * Whether a feature is on.
     *
     * @param string $name
     * @return bool
     */
    public static function enabled(string $name): bool {
        if (self::$enabled === null) {
            $hook = new register_features();
            \core\di::get(\core\hook\manager::class)->dispatch($hook);
            self::$enabled = array_fill_keys($hook->get_enabled(), true);
        }
        return isset(self::$enabled[$name]);
    }

    /**
     * Throw when a feature is off. For web services and scripts that only exist for that feature.
     *
     * @param string $name
     */
    public static function require(string $name): void {
        if (!self::enabled($name)) {
            throw new \moodle_exception('featureunavailable', 'local_retanipage_builder');
        }
    }

    /**
     * Flags of all known features, for JavaScript.
     *
     * @return bool[] By name.
     */
    public static function export_for_js(): array {
        $out = [];
        foreach (self::NAMES as $name) {
            $out[$name] = self::enabled($name);
        }
        return $out;
    }

    /**
     * Forget the cached flags (unit tests).
     */
    public static function reset(): void {
        self::$enabled = null;
    }
}
