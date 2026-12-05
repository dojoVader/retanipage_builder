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
 * List: bulleted, numbered or checked items, one per line.
 *
 * The class is called listing because list is a reserved word; the type key is listing.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class listing extends retani_block {
    #[\Override]
    public function sortorder(): int {
        return 32;
    }

    #[\Override]
    public function icon(): string {
        return 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01';
    }

    #[\Override]
    public function default_width(): int {
        return 6;
    }

    #[\Override]
    public function default_content(): array {
        return ['title' => '', 'items' => "Watch the welcome video\nIntroduce yourself in the forum\nComplete the first quiz",
            'style' => 'bullet'];
    }

    #[\Override]
    public function content_fields(): array {
        return [
            self::f('content.title', 'text', 'listtitle'),
            self::f('content.items', 'area', 'listitems', ['rows' => 8, 'hint' => get_string('onelineeach', self::C)]),
            self::f('content.style', 'seg', 'liststyle', ['opts' => self::opts(['bullet' => 'listbullet',
                'number' => 'listnumber', 'check' => 'listcheck'])]),
        ];
    }

    #[\Override]
    public function export_for_template(array $block, block_renderer $renderer): array {
        $c = $block['content'];
        $lines = array_values(array_filter(array_map('trim', preg_split('/\R/', (string) $c['items']))));
        return [
            'p' => $c,
            'items' => array_map(fn($t) => ['text' => $t], $lines),
            'numbered' => $c['style'] === 'number',
            'checked' => $c['style'] === 'check',
        ];
    }
}
