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
 * Divider: a horizontal rule, optionally with a centred label.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class divider extends retani_block {
    #[\Override]
    public function sortorder(): int {
        return 58;
    }

    #[\Override]
    public function icon(): string {
        return 'M3 12h18';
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
        return ['label' => '', 'line' => 'solid', 'thickness' => 1];
    }

    #[\Override]
    public function content_fields(): array {
        return [
            self::f('content.label', 'text', 'dividerlabel'),
            self::f('content.line', 'seg', 'borderstyle', ['opts' => self::opts(['solid' => 'solid', 'dashed' => 'dashed',
                'dotted' => 'dotted'])]),
            self::f('content.thickness', 'range', 'borderwidth', ['min' => 1, 'max' => 8, 'step' => 1, 'unit' => 'px']),
        ];
    }

    #[\Override]
    public function export_for_template(array $block, block_renderer $renderer): array {
        $c = $block['content'];
        $line = in_array($c['line'], ['solid', 'dashed', 'dotted'], true) ? $c['line'] : 'solid';
        return ['p' => $c, 'rule' => 'border-top:' . min(8, (int) $c['thickness']) . 'px ' . $line . ' currentColor'];
    }
}
