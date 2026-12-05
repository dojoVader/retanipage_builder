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

namespace local_retanipage_builder;

use core\hook\output\before_standard_head_html_generation;

/**
 * Hook callbacks.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class hook_callbacks {
    /** @var array|null SEO data set by view.php for the page being shown: description, noindex. */
    private static ?array $seo = null;

    /**
     * Register SEO data for the current request.
     *
     * @param string $description
     * @param bool $noindex
     */
    public static function set_seo(string $description, bool $noindex): void {
        self::$seo = ['description' => $description, 'noindex' => $noindex];
    }

    /**
     * Add the meta description and robots tags of builder pages.
     *
     * @param before_standard_head_html_generation $hook
     */
    public static function before_standard_head_html_generation(before_standard_head_html_generation $hook): void {
        if (self::$seo === null) {
            return;
        }
        if (self::$seo['description'] !== '') {
            $hook->add_html('<meta name="description" content="' . s(self::$seo['description']) . '">');
        }
        if (self::$seo['noindex']) {
            $hook->add_html('<meta name="robots" content="noindex, nofollow">');
        }
    }
}
