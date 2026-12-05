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
 * Heading: section title with an optional eyebrow.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class heading extends retani_block {
    #[\Override]
    public function sortorder(): int {
        return 20;
    }

    #[\Override]
    public function icon(): string {
        return 'M6 4v16M18 4v16M6 12h12';
    }

    #[\Override]
    public function default_surface(): string {
        return 'None';
    }

    #[\Override]
    public function default_content(): array {
        return ['eyebrow' => 'This term', 'text' => 'Pick up where you left off', 'align' => 'left', 'size' => 'M'];
    }

    #[\Override]
    public function content_fields(): array {
        return [
            self::f('content.eyebrow', 'text', 'eyebrow'),
            self::f('content.text', 'text', 'heading'),
            self::f('content.size', 'seg', 'size', ['opts' => self::opts(['S' => 'S', 'M' => 'M', 'L' => 'L'], true)]),
            self::f('content.align', 'seg', 'alignment', ['opts' => self::align_opts()]),
        ];
    }

    #[\Override]
    public function export_for_template(array $block, block_renderer $renderer): array {
        $c = $block['content'];
        return ['p' => $c, 'sizeclass' => 'rpb-h-' . strtolower($c['size'] ?? 'M'), 'center' => ($c['align'] ?? '') === 'center'];
    }
}
