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

use local_retanipage_builder\local\blocks\retani_block;

/**
 * Lets other plugins add block types to the page builder palette.
 *
 * Listeners call add() with a retani_block instance. The first type registered for a key wins, so an add-on can
 * never replace a block of this plugin.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\core\attribute\label('Lets other plugins add block types to the Retani page builder.')]
#[\core\attribute\tags('local_retanipage_builder')]
final class register_blocks {
    /** @var retani_block[] By type key. */
    private array $types = [];

    /**
     * Add a block type.
     *
     * @param retani_block $type
     */
    public function add(retani_block $type): void {
        $key = $type->type();
        if (!preg_match('/^[a-z][a-z0-9_]{0,39}$/', $key)) {
            debugging('Invalid page builder block type key: ' . $key, DEBUG_DEVELOPER);
            return;
        }
        $this->types[$key] ??= $type;
    }

    /**
     * Registered types.
     *
     * @return retani_block[] By type key.
     */
    public function get_types(): array {
        return $this->types;
    }
}
