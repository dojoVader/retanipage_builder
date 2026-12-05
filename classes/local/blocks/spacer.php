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

namespace local_retanipage_builder\local\blocks;

use local_retanipage_builder\local\block_renderer;

/**
 * Spacer: empty vertical space.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class spacer extends retani_block {
    #[\Override]
    public function sortorder(): int {
        return 60;
    }

    #[\Override]
    public function icon(): string {
        return 'M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4';
    }

    #[\Override]
    public function default_surface(): string {
        return 'None';
    }

    #[\Override]
    public function default_padding(): string {
        return 'S';
    }

    #[\Override]
    public function default_content(): array {
        return ['h' => 40];
    }

    #[\Override]
    public function content_fields(): array {
        return [self::f('content.h', 'range', 'height', ['min' => 8, 'max' => 160, 'step' => 8, 'unit' => 'px'])];
    }

    #[\Override]
    public function export_for_template(array $block, block_renderer $renderer): array {
        $h = (int) $block['content']['h'];
        return ['height' => $h, 'label' => $renderer->is_editing() ? get_string('spacerlabel', self::C, $h) : ''];
    }
}
