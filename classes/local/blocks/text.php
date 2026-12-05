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
 * Text: a paragraph.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class text extends retani_block {
    #[\Override]
    public function sortorder(): int {
        return 30;
    }

    #[\Override]
    public function icon(): string {
        return 'M4 6h16M4 10h16M4 14h10M4 18h13';
    }

    #[\Override]
    public function default_width(): int {
        return 6;
    }

    #[\Override]
    public function default_content(): array {
        return ['body' => 'Welcome to your learning home. Every course on this page counts towards your certificate. ' .
            'Ask your tutor in the course forum if you get stuck.'];
    }

    #[\Override]
    public function content_fields(): array {
        return [self::f('content.body', 'area', 'body', ['rows' => 8])];
    }

    #[\Override]
    public function export_for_template(array $block, block_renderer $renderer): array {
        return ['p' => $block['content']];
    }
}
