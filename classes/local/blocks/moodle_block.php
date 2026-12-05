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

use local_retanipage_builder\local\moodle_blocks;

/**
 * A real Moodle block plugin placed on a builder page (block_myoverview, block_timeline, ...).
 *
 * The block renders itself; the builder only keeps its block instance id, whether its header shows, and the
 * layout and style settings shared by every block. Supported plugins are listed in moodle_blocks.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class moodle_block extends block_type {
    /**
     * Constructor.
     *
     * @param string $blockname Block plugin name without the block_ prefix.
     * @param string $icon Palette icon path.
     * @param int $width Default width.
     */
    public function __construct(
        /** @var string Block plugin name without the block_ prefix. */
        protected readonly string $blockname,
        /** @var string Palette icon path. */
        protected readonly string $iconpath,
        /** @var int Default width. */
        protected readonly int $width,
    ) {
    }

    /**
     * Block plugin name without the block_ prefix.
     *
     * @return string
     */
    public function blockname(): string {
        return $this->blockname;
    }

    #[\Override]
    public function type(): string {
        return moodle_blocks::PREFIX . $this->blockname;
    }

    #[\Override]
    public function source(): string {
        return 'moodle';
    }

    #[\Override]
    public function group(): string {
        return 'moodle';
    }

    #[\Override]
    public function label(): string {
        return get_string('pluginname', 'block_' . $this->blockname);
    }

    #[\Override]
    public function description(): string {
        return get_string('moodleblockdesc', self::C, $this->label());
    }

    #[\Override]
    public function icon(): string {
        return $this->iconpath;
    }

    #[\Override]
    public function default_width(): int {
        return $this->width;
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
        return ['instanceid' => 0, 'showheader' => true];
    }

    #[\Override]
    public function content_fields(): array {
        return [self::f('content.showheader', 'toggle', 'showblockheader')];
    }
}
