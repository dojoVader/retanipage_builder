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
 * Table: rows of cells separated by |, the first row as the header.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class table extends retani_block {
    #[\Override]
    public function group(): string {
        return 'layout';
    }

    #[\Override]
    public function sortorder(): int {
        return 45;
    }

    #[\Override]
    public function icon(): string {
        return 'M3 5h18v14H3zM3 10h18M3 15h18M9 5v14';
    }

    #[\Override]
    public function default_content(): array {
        return [
            'caption' => 'Term dates',
            'rows' => "Term | Starts | Ends\nAutumn | 8 September | 19 December\nSpring | 12 January | 27 March\n" .
                "Summer | 20 April | 17 July",
            'header' => true,
            'striped' => true,
        ];
    }

    #[\Override]
    public function content_fields(): array {
        return [
            self::f('content.caption', 'text', 'tablecaption'),
            self::f('content.rows', 'area', 'tablerows', ['rows' => 10, 'mono' => true,
                'hint' => get_string('tablerowshint', self::C)]),
            self::f('content.header', 'toggle', 'tableheader'),
            self::f('content.striped', 'toggle', 'tablestriped'),
        ];
    }

    #[\Override]
    public function export_for_template(array $block, block_renderer $renderer): array {
        $c = $block['content'];
        $rows = [];
        foreach (preg_split('/\R/', (string) $c['rows']) as $line) {
            if (trim($line) === '') {
                continue;
            }
            $rows[] = array_map(fn($cell) => ['text' => trim($cell)], explode('|', $line));
        }
        $head = (!empty($c['header']) && $rows) ? array_shift($rows) : [];
        return [
            'p' => $c,
            'head' => $head,
            'hashead' => !empty($head),
            'rows' => array_map(fn($cells) => ['cells' => $cells], $rows),
            'striped' => !empty($c['striped']),
        ];
    }
}
