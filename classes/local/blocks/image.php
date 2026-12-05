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
 * Image: an uploaded image or abstract artwork, with a caption.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class image extends retani_block {
    #[\Override]
    public function group(): string {
        return 'layout';
    }

    #[\Override]
    public function sortorder(): int {
        return 40;
    }

    #[\Override]
    public function icon(): string {
        return 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6';
    }

    #[\Override]
    public function default_width(): int {
        return 6;
    }

    #[\Override]
    public function default_art(): ?array {
        return ['Waves', 'Ink', 5];
    }

    #[\Override]
    public function default_content(): array {
        return ['caption' => 'Abstract composition, series 01', 'ratio' => '16:9', 'imgsource' => 'abstract', 'alt' => ''];
    }

    #[\Override]
    public function content_fields(): array {
        return array_merge([
            self::f('content.caption', 'text', 'caption'),
            self::f('content.ratio', 'seg', 'aspectratio', ['opts' => self::opts(['16:9' => '16:9', '4:3' => '4:3',
                '1:1' => '1:1'], true)]),
        ], self::image_fields());
    }

    #[\Override]
    public function export_for_template(array $block, block_renderer $renderer): array {
        $c = $block['content'];
        return ['p' => $c, 'ratio' => str_replace(':', ' / ', $c['ratio'] ?? '16:9'), 'image' => $renderer->image($block)];
    }
}
