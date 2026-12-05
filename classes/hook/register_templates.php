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

namespace local_retanipage_builder\hook;

/**
 * Lets other plugins add page templates to the builder's template picker.
 *
 * A template is a list of [block type, content overrides] pairs. Types that are not installed are skipped when the
 * template is built, so a template never produces a broken page.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\core\attribute\label('Lets other plugins add page templates to the Retani page builder.')]
#[\core\attribute\tags('local_retanipage_builder')]
final class register_templates {
    /** @var array[] By key: name, description, blocks. */
    private array $templates = [];

    /**
     * Add a template.
     *
     * @param string $key Unique key.
     * @param string $name Shown in the picker.
     * @param string $description Shown in the picker.
     * @param array $blocks List of [type, content overrides, style overrides].
     */
    public function add(string $key, string $name, string $description, array $blocks): void {
        $this->templates[$key] ??= ['name' => $name, 'description' => $description, 'blocks' => $blocks];
    }

    /**
     * Registered templates.
     *
     * @return array[] By key.
     */
    public function get_templates(): array {
        return $this->templates;
    }
}
