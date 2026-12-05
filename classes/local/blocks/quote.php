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
 * Quote: a pull quote with its source.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class quote extends retani_block {
    #[\Override]
    public function sortorder(): int {
        return 34;
    }

    #[\Override]
    public function icon(): string {
        return 'M7 7h4v4c0 3-2 5-4 6M15 7h4v4c0 3-2 5-4 6';
    }

    #[\Override]
    public function default_surface(): string {
        return 'Sand';
    }

    #[\Override]
    public function default_content(): array {
        return ['text' => 'Education is the most powerful weapon which you can use to change the world.',
            'cite' => 'Nelson Mandela', 'role' => '', 'align' => 'left'];
    }

    #[\Override]
    public function content_fields(): array {
        return [
            self::f('content.text', 'area', 'quotetext', ['rows' => 4]),
            self::f('content.cite', 'text', 'quotecite'),
            self::f('content.role', 'text', 'quoterole'),
            self::f('content.align', 'seg', 'alignment', ['opts' => self::align_opts()]),
        ];
    }

    #[\Override]
    public function export_for_template(array $block, block_renderer $renderer): array {
        return ['p' => $block['content'], 'center' => ($block['content']['align'] ?? '') === 'center'];
    }
}
