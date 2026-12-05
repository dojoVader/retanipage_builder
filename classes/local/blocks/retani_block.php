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

use local_retanipage_builder\local\art;
use local_retanipage_builder\local\block_renderer;

/**
 * A content block rendered by this plugin.
 *
 * To add a block type, add a class in this namespace that extends retani_block, plus the template
 * templates/blocks/{type}.mustache and the strings block_{type} and block_{type}_desc. The type key is the class name.
 *
 * Other plugins add blocks through the local_retanipage_builder\hook\register_blocks hook. Their classes override
 * the C constant with their own component, so label, description, template and field strings come from that plugin
 * (field strings fall back to this plugin's shared strings).
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
abstract class retani_block extends block_type {
    /**
     * Palette position among Retani blocks (lower first).
     *
     * @return int
     */
    abstract public function sortorder(): int;

    /**
     * Data for the block's template (the wrapper classes and styles are added by the renderer).
     *
     * @param array $block Normalised block.
     * @param block_renderer $renderer
     * @return array
     */
    abstract public function export_for_template(array $block, block_renderer $renderer): array;

    #[\Override]
    public function type(): string {
        return (new \ReflectionClass($this))->getShortName();
    }

    #[\Override]
    public function source(): string {
        return 'retani';
    }

    #[\Override]
    public function group(): string {
        return 'text';
    }

    #[\Override]
    public function label(): string {
        return get_string('block_' . $this->type(), static::C);
    }

    #[\Override]
    public function description(): string {
        return get_string('block_' . $this->type() . '_desc', static::C);
    }

    /**
     * Component that provides the block (its strings and template).
     *
     * @return string
     */
    public function component(): string {
        return static::C;
    }

    /**
     * Template name.
     *
     * @return string
     */
    public function template(): string {
        return static::C . '/blocks/' . $this->type();
    }

    /**
     * Run once per page view when the block is shown on the live page (not in the builder), for example to load
     * the JavaScript the block needs.
     */
    public function require_js(): void {
    }

    /**
     * Image source fields shared by blocks with an image: abstract artwork or an uploaded file.
     *
     * @param array|null $showif Extra condition for all fields.
     * @return array
     */
    protected static function image_fields(?array $showif = null): array {
        $file = ['content.imgsource' => 'file'] + ($showif ?? []);
        $abstract = ['content.imgsource' => 'abstract'] + ($showif ?? []);
        return [
            self::f('content.imgsource', 'seg', 'imagesource', ['opts' => self::opts(['abstract' => 'imgabstract',
                'file' => 'imgupload']), 'showif' => $showif]),
            self::f('content.image', 'image', 'imagefile', ['showif' => $file]),
            self::f('content.alt', 'text', 'alttext', ['hint' => self::str('alttexthint'), 'showif' => $file]),
            self::f('art.kind', 'seg', 'artwork', ['opts' => self::opts(array_combine(art::KINDS, art::KINDS), true),
                'showif' => $abstract]),
            self::f('art.color', 'seg', 'colourway', ['opts' => self::opts(array_combine(art::COLORS, art::COLORS), true),
                'showif' => $abstract]),
            self::f('art.seed', 'range', 'variation', ['min' => 1, 'max' => 60, 'step' => 1, 'showif' => $abstract]),
        ];
    }

    /**
     * Left / centre alignment options.
     *
     * @return array
     */
    protected static function align_opts(): array {
        return self::opts(['left' => 'alignleft', 'center' => 'aligncenter']);
    }
}
