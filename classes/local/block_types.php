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

namespace local_retanipage_builder\local;

use local_retanipage_builder\hook\register_blocks;
use local_retanipage_builder\hook\register_templates;
use local_retanipage_builder\local\blocks\block_type;
use local_retanipage_builder\local\blocks\moodle_block;
use local_retanipage_builder\local\blocks\retani_block;

/**
 * Registry of block types.
 *
 * Retani blocks are the retani_block classes in local_retanipage_builder\local\blocks (one class per type, found
 * automatically), then those other plugins add through the register_blocks hook. Moodle blocks are the supported
 * block plugins installed on the site (see moodle_blocks).
 *
 * A stored block whose type is no longer registered (its add-on was removed) is kept as a locked block: it is not
 * shown to visitors, editors see a notice, and saving the page keeps its data so it comes back with the add-on.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class block_types {
    /** @var int[] Allowed widths on the 12 column grid. */
    public const WIDTHS = [12, 8, 6, 4];

    /** @var string[] Block surfaces. */
    public const TONES = ['White', 'Sand', 'Dark', 'Lime', 'None'];

    /** @var string[] Regions. */
    public const REGIONS = ['main', 'left', 'right'];

    /** @var block_type[]|null Request cache, by type key, in palette order. */
    private static ?array $types = null;

    /** @var string Pattern of a type key. */
    public const TYPE_PATTERN = '/^[a-z][a-z0-9_]{0,39}$/';

    /**
     * All block types, Retani first (by group, then sortorder) then Moodle blocks.
     *
     * @return block_type[] By type key.
     */
    public static function all(): array {
        if (self::$types === null) {
            $retani = [];
            $classes = \core_component::get_component_classes_in_namespace('local_retanipage_builder', 'local\blocks');
            foreach (array_keys($classes) as $classname) {
                if (is_subclass_of($classname, retani_block::class) && !(new \ReflectionClass($classname))->isAbstract()) {
                    $retani[] = new $classname();
                }
            }
            $hook = new register_blocks();
            \core\di::get(\core\hook\manager::class)->dispatch($hook);
            $own = array_map(fn(retani_block $t) => $t->type(), $retani);
            foreach ($hook->get_types() as $key => $type) {
                if (!in_array($key, $own, true) && !str_starts_with($key, moodle_blocks::PREFIX)) {
                    $retani[] = $type;
                }
            }
            $order = array_flip(block_type::GROUPS);
            usort($retani, fn(retani_block $a, retani_block $b) =>
                [$order[$a->group()] ?? 99, $a->sortorder()] <=> [$order[$b->group()] ?? 99, $b->sortorder()]);
            self::$types = [];
            foreach ($retani as $type) {
                self::$types[$type->type()] = $type;
            }
            foreach (moodle_blocks::available() as $name => [$icon, $width]) {
                $type = new moodle_block($name, $icon, $width);
                self::$types[$type->type()] = $type;
            }
        }
        return self::$types;
    }

    /**
     * Forget the cached types (unit tests).
     */
    public static function reset(): void {
        self::$types = null;
    }

    /**
     * Whether a type key is well formed (it may still be unregistered).
     *
     * @param string $type
     * @return bool
     */
    public static function valid_key(string $type): bool {
        return (bool) preg_match(self::TYPE_PATTERN, $type) || (str_starts_with($type, moodle_blocks::PREFIX) &&
            (bool) preg_match('/^[a-z0-9_]{1,60}$/', $type));
    }

    /**
     * Whether a block type exists.
     *
     * @param string $type
     * @return bool
     */
    public static function exists(string $type): bool {
        return isset(self::all()[$type]);
    }

    /**
     * Get one type.
     *
     * @param string $type
     * @return block_type
     */
    public static function get(string $type): block_type {
        if (!self::exists($type)) {
            throw new \invalid_parameter_exception('Unknown block type: ' . $type);
        }
        return self::all()[$type];
    }

    /**
     * All type keys.
     *
     * @return string[]
     */
    public static function names(): array {
        return array_keys(self::all());
    }

    /**
     * A new block with default values, in the client data shape.
     *
     * @param string $type
     * @param array $content Content overrides.
     * @return array
     */
    public static function make(string $type, array $content = []): array {
        return self::get($type)->make($content);
    }

    /**
     * Blocks for the "Course landing" starter template. Moodle blocks that are not installed are left out.
     *
     * @return array
     */
    public static function starter_template(): array {
        return self::build_template([
            ['hero', []],
            [moodle_blocks::PREFIX . 'myoverview', []],
            [moodle_blocks::PREFIX . 'timeline', []],
            ['heading', ['text' => 'What’s happening', 'eyebrow' => 'News and dates']],
            [moodle_blocks::PREFIX . 'news_items', []],
            [moodle_blocks::PREFIX . 'calendar_month', []],
        ]);
    }

    /**
     * Build template blocks, leaving out types that are not installed.
     *
     * @param array $wanted List of [type, content overrides, style overrides].
     * @return array Blocks in the client shape.
     */
    public static function build_template(array $wanted): array {
        $blocks = [];
        foreach ($wanted as $entry) {
            [$type, $content] = $entry + [1 => []];
            if (self::exists($type)) {
                $block = self::make($type, $content);
                $block['style'] = array_merge($block['style'], $entry[2] ?? []);
                $blocks[] = $block;
            }
        }
        return $blocks;
    }

    /**
     * Page templates for the builder's picker: the free ones, then those added through the register_templates hook.
     *
     * @return array[] List of key, name, description, blocks (client shape).
     */
    public static function templates(): array {
        $c = 'local_retanipage_builder';
        $list = [
            'blank' => ['name' => get_string('templateblank', $c), 'description' => get_string('templateblank_desc', $c),
                'blocks' => []],
            'courselanding' => ['name' => get_string('templatecourselanding', $c),
                'description' => get_string('templatecourselanding_desc', $c), 'blocks' => self::starter_template()],
        ];
        $hook = new register_templates();
        \core\di::get(\core\hook\manager::class)->dispatch($hook);
        foreach ($hook->get_templates() as $key => $template) {
            if (!isset($list[$key])) {
                $template['blocks'] = self::build_template($template['blocks']);
                $list[$key] = $template;
            }
        }
        $out = [];
        foreach ($list as $key => $template) {
            $out[] = ['key' => (string) $key] + $template;
        }
        return $out;
    }

    /**
     * Definitions for the builder JS.
     *
     * @return array By type key.
     */
    public static function export_for_js(): array {
        return array_map(fn(block_type $type) => $type->export_for_js(), self::all());
    }

    /**
     * Palette group names for the builder JS, in order.
     *
     * @return array List of key, name.
     */
    public static function groups_for_js(): array {
        return array_map(
            fn($g) => ['key' => $g, 'name' => get_string('palette_' . $g, 'local_retanipage_builder')],
            block_type::GROUPS
        );
    }
}
