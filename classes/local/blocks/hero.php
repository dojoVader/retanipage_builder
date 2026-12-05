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
 * Hero: eyebrow, large headline, intro, call to action and an image or artwork.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class hero extends retani_block {
    #[\Override]
    public function group(): string {
        return 'layout';
    }

    #[\Override]
    public function sortorder(): int {
        return 10;
    }

    #[\Override]
    public function icon(): string {
        return 'M3 5h18v14H3zM7 10h6M7 14h4';
    }

    #[\Override]
    public function default_surface(): string {
        return 'Dark';
    }

    #[\Override]
    public function default_padding(): string {
        return 'L';
    }

    #[\Override]
    public function default_art(): ?array {
        return ['Orbit', 'Lime', 3];
    }

    #[\Override]
    public function default_content(): array {
        return [
            'eyebrow' => 'Retani learning',
            'title' => 'Learn the skills employers are hiring for',
            'sub' => 'Self-paced courses with certificates, built with employers and taught by practitioners.',
            'cta' => 'Browse courses',
            'ctaurl' => '/course/index.php',
            'tone' => 'Dark',
            'img' => true,
            'imgsource' => 'abstract',
            'alt' => '',
        ];
    }

    #[\Override]
    public function content_fields(): array {
        return array_merge([
            self::f('content.eyebrow', 'text', 'eyebrow'),
            self::f('content.title', 'area', 'headline', ['rows' => 3]),
            self::f('content.sub', 'area', 'intro', ['rows' => 3]),
            self::f('content.cta', 'text', 'buttonlabel'),
            self::f('content.ctaurl', 'text', 'buttonlink', ['hint' => get_string('urlhint', self::C)]),
            self::f('content.img', 'toggle', 'showimage'),
        ], self::image_fields(['content.img' => true]));
    }

    /**
     * The hero picks a tone (which sets its surface) instead of a free background.
     *
     * @return array
     */
    #[\Override]
    protected function surface_field(): array {
        return self::f('content.tone', 'seg', 'tone', ['opts' => self::opts(['Dark' => 'tonedark', 'Lime' => 'tonelime',
            'White' => 'tonewhite'])]);
    }

    #[\Override]
    public function export_for_template(array $block, block_renderer $renderer): array {
        $c = $block['content'];
        return [
            'p' => $c,
            'ctahref' => block_data::absolute_url($c['ctaurl'] ?? ''),
            'hasimage' => !empty($c['img']),
            'image' => $renderer->image($block),
        ];
    }
}
