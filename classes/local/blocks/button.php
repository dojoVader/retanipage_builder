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

use local_retanipage_builder\local\block_data;
use local_retanipage_builder\local\block_renderer;

/**
 * Button: a call to action linking to a page or URL.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class button extends retani_block {
    #[\Override]
    public function group(): string {
        return 'layout';
    }

    #[\Override]
    public function sortorder(): int {
        return 50;
    }

    #[\Override]
    public function icon(): string {
        return 'M3 8h18v8H3zM8 12h8';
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
        return ['label' => 'See all courses', 'url' => '/course/index.php', 'variant' => 'Primary', 'align' => 'left',
            'newtab' => false];
    }

    #[\Override]
    public function content_fields(): array {
        return [
            self::f('content.label', 'text', 'label'),
            self::f('content.url', 'text', 'buttonlink', ['hint' => get_string('urlhint', self::C)]),
            self::f('content.newtab', 'toggle', 'opennewtab'),
            self::f('content.variant', 'seg', 'buttonstyle', ['opts' => self::opts(['Primary' => 'primary',
                'Secondary' => 'secondary'])]),
            self::f('content.align', 'seg', 'alignment', ['opts' => self::align_opts()]),
        ];
    }

    #[\Override]
    public function export_for_template(array $block, block_renderer $renderer): array {
        $c = $block['content'];
        return [
            'p' => $c,
            'href' => block_data::absolute_url($c['url'] ?? ''),
            'primary' => ($c['variant'] ?? 'Primary') === 'Primary',
            'center' => ($c['align'] ?? '') === 'center',
            'newtab' => !empty($c['newtab']),
        ];
    }
}
