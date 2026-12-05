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

/**
 * A block type of the page builder: palette entry, default values and inspector fields.
 *
 * Subclasses describe one type each. Retani blocks extend retani_block; Moodle block plugins are wrapped by
 * moodle_block. The registry is local_retanipage_builder\local\block_types.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
abstract class block_type {
    /** @var string Plugin component. */
    protected const C = 'local_retanipage_builder';

    /** @var string[] Palette groups, in palette order. */
    public const GROUPS = ['text', 'layout', 'sections', 'media', 'interactive', 'moodle'];

    /** @var int Most items a repeatable list may hold. */
    public const MAX_ITEMS = 50;

    /**
     * Type key stored in local_retani_block.blocktype and used by the builder.
     *
     * @return string
     */
    abstract public function type(): string;

    /**
     * Where the block comes from: retani (this plugin's templates) or moodle (a block plugin).
     *
     * @return string
     */
    abstract public function source(): string;

    /**
     * Palette label.
     *
     * @return string
     */
    abstract public function label(): string;

    /**
     * Palette tooltip.
     *
     * @return string
     */
    abstract public function description(): string;

    /**
     * SVG path of the palette icon (24x24 viewbox, stroked).
     *
     * @return string
     */
    abstract public function icon(): string;

    /**
     * Palette group, one of GROUPS.
     *
     * @return string
     */
    public function group(): string {
        return 'layout';
    }

    /**
     * Default width on the 12 column grid (12, 8, 6 or 4).
     *
     * @return int
     */
    public function default_width(): int {
        return 12;
    }

    /**
     * Default surface: White, Sand, Dark, Lime or None.
     *
     * @return string
     */
    public function default_surface(): string {
        return 'White';
    }

    /**
     * Default padding preset: S, M or L.
     *
     * @return string
     */
    public function default_padding(): string {
        return 'M';
    }

    /**
     * Default content values. Their PHP types also drive validation (see block_data::normalise()).
     *
     * @return array
     */
    abstract public function default_content(): array;

    /**
     * Default abstract artwork [kind, colour, seed], or null when the block has no artwork.
     *
     * @return array|null
     */
    public function default_art(): ?array {
        return null;
    }

    /**
     * Fields of the inspector's Content group.
     *
     * @return array
     */
    abstract public function content_fields(): array;

    /**
     * A new block of this type, in the builder's data shape.
     *
     * @param array $content Content overrides.
     * @return array
     */
    public function make(array $content = []): array {
        $art = $this->default_art();
        return [
            'id' => 0,
            'type' => $this->type(),
            'region' => 'main',
            'visible' => true,
            'content' => array_merge($this->default_content(), $content),
            'style' => ['w' => $this->default_width(), 'bg' => $this->default_surface(), 'pad' => $this->default_padding()],
            'customcss' => '',
            'art' => $art ? ['kind' => $art[0], 'color' => $art[1], 'seed' => $art[2]] : null,
        ];
    }

    /**
     * Palette entry, defaults and inspector groups for the builder.
     *
     * @return array
     */
    public function export_for_js(): array {
        return [
            'type' => $this->type(),
            'label' => $this->label(),
            'description' => $this->description(),
            'source' => $this->source(),
            'group' => $this->group(),
            'icon' => $this->icon(),
            'defaults' => $this->make(),
            'groups' => $this->groups_with_blanks(),
        ];
    }

    /**
     * Inspector groups, with the values of a new item on each items field.
     *
     * @return array
     */
    protected function groups_with_blanks(): array {
        $schemas = $this->list_schemas();
        $groups = $this->groups();
        foreach ($groups as $g => $group) {
            foreach ($group['fields'] as $i => $field) {
                if ($field['kind'] === 'items') {
                    $groups[$g]['fields'][$i]['blank'] = $schemas[substr($field['key'], strlen('content.'))] ?? [];
                }
            }
        }
        return $groups;
    }

    /**
     * All inspector groups.
     *
     * @return array
     */
    public function groups(): array {
        $groups = [
            ['name' => get_string('groupcontent', self::C), 'fields' => $this->content_fields()],
            ['name' => get_string('grouplayout', self::C), 'fields' => $this->layout_fields()],
            ['name' => get_string('groupstyle', self::C), 'fields' => $this->style_fields()],
            ['name' => get_string('groupeffects', self::C), 'fields' => $this->effects_fields()],
        ];
        $css = $this->css_fields();
        if (!\local_retanipage_builder\local\feature::enabled('customcss')) {
            // Keep the reset button; the CSS box is an optional feature.
            $css = array_values(array_filter($css, fn($f) => $f['key'] !== 'customcss'));
            $groups[] = ['name' => get_string('groupreset', self::C), 'fields' => $css];
        } else {
            $groups[] = ['name' => get_string('groupcustomcss', self::C), 'fields' => $css];
        }
        return $groups;
    }

    /**
     * Shape of each repeatable list in the content: content key => [sub key => default value].
     *
     * Derived from default_content(): a content value that is a list of arrays is a repeatable list, and its first
     * item gives the sub keys and their types. Every item also gets a stable 'key' (see block_data).
     *
     * @return array
     */
    public function list_schemas(): array {
        $out = [];
        foreach ($this->default_content() as $key => $value) {
            if (is_array($value) && array_is_list($value) && $value && is_array($value[0])) {
                $out[$key] = $value[0];
            }
        }
        return $out;
    }

    /**
     * Surface field of the Layout group.
     *
     * @return array
     */
    protected function surface_field(): array {
        return self::f('style.bg', 'seg', 'background', ['opts' => self::opts(['White' => 'tonewhite', 'Sand' => 'tonesand',
            'Dark' => 'tonedark', 'None' => 'tonenone'])]);
    }

    /**
     * Layout group: width, sidebar region, surface, padding, visibility.
     *
     * @return array
     */
    protected function layout_fields(): array {
        return [
            self::f('style.w', 'seg', 'width', ['opts' => self::opts(['12' => 'widthfull', '8' => 'widthtwothirds',
                '6' => 'widthhalf', '4' => 'widththird'])]),
            self::f('region', 'seg', 'region', ['opts' => self::opts(['main' => 'regionmain', 'left' => 'regionleft',
                'right' => 'regionright']), 'pagelayout' => 'sidebars']),
            $this->surface_field(),
            self::f('style.pad', 'seg', 'paddingpreset', ['opts' => self::opts(['S' => 'S', 'M' => 'M', 'L' => 'L'], true)]),
            self::f('visible', 'toggle', 'blockvisible'),
        ];
    }

    /**
     * Style group: corners, colours, padding and border.
     *
     * @return array
     */
    protected function style_fields(): array {
        return [
            self::f('style.radius', 'range', 'cornerradius', ['min' => 0, 'max' => 40, 'step' => 1, 'unit' => 'px']),
            self::f('style.inner', 'seg', 'innerelements', ['opts' => self::opts(['Square' => 'square', 'Soft' => 'soft',
                'Round' => 'round'])]),
            self::f('style.bgc', 'color', 'backgroundcolour'),
            self::f('style.fg', 'color', 'textcolour'),
            self::f('style.padpx', 'range', 'padding', ['min' => 0, 'max' => 96, 'step' => 2, 'unit' => 'px']),
            self::f('style.bs', 'seg', 'borderstyle', ['opts' => self::opts(['Auto' => 'auto', 'Solid' => 'solid',
                'Dashed' => 'dashed', 'None' => 'none'])]),
            self::f('style.bw', 'range', 'borderwidth', ['min' => 0, 'max' => 12, 'step' => 1, 'unit' => 'px']),
            self::f('style.bc', 'color', 'bordercolour'),
        ];
    }

    /**
     * Effects group: shadow, opacity, scale, font, space above.
     *
     * @return array
     */
    protected function effects_fields(): array {
        return [
            self::f('style.shadow', 'seg', 'shadow', ['opts' => self::opts(['None' => 'none', 'Soft' => 'soft',
                'Medium' => 'medium', 'Hard' => 'hard'])]),
            self::f('style.opacity', 'range', 'opacity', ['min' => 10, 'max' => 100, 'step' => 5, 'unit' => '%']),
            self::f('style.scale', 'range', 'scale', ['min' => 70, 'max' => 140, 'step' => 5, 'unit' => '%']),
            self::f('style.font', 'seg', 'font', ['opts' => self::opts(['Sans' => 'fontsans', 'Serif' => 'fontserif',
                'Mono' => 'fontmono'])]),
            self::f('style.mt', 'range', 'margintop', ['min' => 0, 'max' => 96, 'step' => 4, 'unit' => 'px']),
        ];
    }

    /**
     * Custom CSS group.
     *
     * @return array
     */
    protected function css_fields(): array {
        return [
            self::f('customcss', 'area', 'customcss', ['rows' => 6, 'hint' => get_string('cssdeclarations', self::C),
                'mono' => true]),
            self::f('resetstyle', 'button', 'resetstyles'),
        ];
    }

    /**
     * A repeatable list field: each item is edited with the sub fields.
     *
     * @param string $key Content key, e.g. content.items.
     * @param string $label String id in this plugin.
     * @param array $fields Sub field specs; their keys are item keys (title, not content.title).
     * @param array $extra Other spec keys: itemlabel (sub key used as the item title), max, addlabel.
     * @return array
     */
    protected static function items(string $key, string $label, array $fields, array $extra = []): array {
        return self::f($key, 'items', $label, array_merge(['fields' => $fields, 'max' => self::MAX_ITEMS,
            'addlabel' => get_string('additem', self::C), 'itemlabel' => $fields[0]['key'] ?? ''], $extra));
    }

    /**
     * Build a field spec.
     *
     * @param string $key Data path, e.g. content.title, style.radius, art.seed.
     * @param string $kind text, area, seg, toggle, range, color, image, select, button.
     * @param string $label String id in this plugin.
     * @param array $extra Other spec keys: opts, hint, min, max, step, unit, rows, mono, showif, pagelayout.
     * @return array
     */
    protected static function f(string $key, string $kind, string $label, array $extra = []): array {
        return array_merge(['key' => $key, 'kind' => $kind, 'label' => static::str($label)], $extra);
    }

    /**
     * A string of the block's component, falling back to this plugin's shared strings.
     *
     * @param string $id
     * @param mixed $a
     * @return string
     */
    protected static function str(string $id, $a = null): string {
        $sm = get_string_manager();
        $component = static::C;
        if ($component !== self::C && !$sm->string_exists($id, $component)) {
            $component = self::C;
        }
        return get_string($id, $component, $a);
    }

    /**
     * Option list for seg and select fields.
     *
     * @param array $values value => string id (or the literal label when $literal).
     * @param bool $literal
     * @return array
     */
    protected static function opts(array $values, bool $literal = false): array {
        $out = [];
        foreach ($values as $value => $label) {
            $out[] = ['value' => (string) $value, 'label' => $literal ? (string) $label : static::str($label)];
        }
        return $out;
    }
}
