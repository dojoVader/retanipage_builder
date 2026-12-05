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

use core\context\system as context_system;
use local_retanipage_builder\local\blocks\moodle_block;
use local_retanipage_builder\local\blocks\retani_block;

/**
 * Renders blocks to HTML. Used by the live page and, through a web service, by the builder canvas.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class block_renderer {
    /** @var string Component. */
    private const C = 'local_retanipage_builder';

    /** @var bool Builder canvas mode: Moodle blocks render on their own page with their JavaScript collected. */
    private bool $editing;

    /** @var bool[] Block types whose require_js() already ran. */
    private static array $jsdone = [];

    /**
     * Constructor.
     *
     * @param bool $editing
     */
    public function __construct(bool $editing = false) {
        $this->editing = $editing;
    }

    /**
     * Whether blocks are rendered for the builder canvas.
     *
     * @return bool
     */
    public function is_editing(): bool {
        return $this->editing;
    }

    /**
     * Render one block.
     *
     * @param array $block Normalised block (client shape).
     * @return string
     */
    public function render(array $block): string {
        return $this->render_with_js($block)['html'];
    }

    /**
     * Render one block, with the JavaScript a Moodle block needs when it is shown in the builder canvas.
     *
     * On the live page the JavaScript goes to $PAGE->requires as usual and js is empty.
     *
     * @param array $block Normalised block (client shape).
     * @return array{html: string, js: string}
     */
    public function render_with_js(array $block): array {
        if (!empty($block['locked']) || !block_types::exists($block['type'])) {
            // Its add-on is not installed: nothing for visitors, a notice for editors.
            if (!$this->editing) {
                return ['html' => '', 'js' => ''];
            }
            return ['html' => self::output()->render_from_template(self::C . '/blocks/locked', $this->wrapper($block) +
                ['typename' => $block['type']]), 'js' => ''];
        }
        $type = block_types::get($block['type']);
        if ($type instanceof retani_block) {
            if (!$this->editing && empty(self::$jsdone[$type->type()])) {
                self::$jsdone[$type->type()] = true;
                $type->require_js();
            }
            $context = $this->wrapper($block) + $type->export_for_template($block, $this);
            return ['html' => self::output()->render_from_template($type->template(), $context), 'js' => ''];
        }

        // A real Moodle block, rendered by its own plugin.
        if (!$type instanceof moodle_block) {
            throw new \coding_exception('Unsupported block type class: ' . get_class($type));
        }
        $blockname = $type->blockname();
        $showheader = !empty($block['content']['showheader']);
        $instance = moodle_blocks::get_instance((int) ($block['content']['instanceid'] ?? 0), $blockname);
        $inner = '';
        $js = '';
        if ($instance) {
            if ($this->editing) {
                ['html' => $inner, 'js' => $js] = moodle_blocks::render_isolated($instance, $showheader);
            } else {
                $inner = moodle_blocks::render($instance, $showheader);
            }
        }
        if ($inner === '' && !$this->editing) {
            // Nothing for this user (for example the login block for someone already logged in).
            return ['html' => '', 'js' => ''];
        }
        $context = $this->wrapper($block);
        $context['classes'] .= ' rpb-moodle';
        $context += [
            'blockhtml' => $inner,
            'isempty' => $inner === '',
            'label' => get_string('pluginname', 'block_' . $blockname),
        ];
        return ['html' => self::output()->render_from_template(self::C . '/blocks/moodle', $context), 'js' => $js];
    }

    /**
     * The core renderer for the current page.
     *
     * This class renders page builder blocks and is not a Moodle output renderer, so it has no $this->page or
     * $this->output; the sniff below only matches the class name.
     *
     * @return \core\output\renderer_base
     */
    private static function output(): \core\output\renderer_base {
        // phpcs:disable moodle.PHP.ForbiddenGlobalUse.BadGlobal
        global $PAGE;
        return $PAGE->get_renderer('core');
        // phpcs:enable
    }

    /**
     * Classes and inline styles of the block section.
     *
     * @param array $block
     * @return array
     */
    private function wrapper(array $block): array {
        $st = $block['style'];
        $tone = $block['type'] === 'hero' ? ($block['content']['tone'] ?? 'Dark') : ($st['bg'] ?? 'White');
        $classes = [
            'rpb-block-' . $block['type'],
            'rpb-tone-' . strtolower($tone),
            'rpb-pad-' . strtolower($st['pad'] ?? 'M'),
            'rpb-shadow-' . strtolower($st['shadow'] ?? 'None'),
            'rpb-font-' . strtolower($st['font'] ?? 'Sans'),
            'rpb-inner-' . strtolower($st['inner'] ?? 'Square'),
        ];
        $css = [];
        if (!empty($st['bgc'])) {
            $css[] = '--rpb-surf:' . $st['bgc'];
        }
        if (!empty($st['fg'])) {
            $css[] = '--rpb-ink:' . $st['fg'];
            $css[] = '--rpb-muted:color-mix(in oklab,' . $st['fg'] . ' 70%,transparent)';
        }
        if (!empty($st['bc'])) {
            $css[] = '--rpb-bcolor:' . $st['bc'];
        }
        if (isset($st['bs']) && $st['bs'] !== 'Auto') {
            $css[] = '--rpb-bstyle:' . strtolower($st['bs']);
        }
        if (isset($st['bw'])) {
            $css[] = '--rpb-bwidth:' . $st['bw'] . 'px';
        }
        if (isset($st['padpx'])) {
            $css[] = '--rpb-pad:' . $st['padpx'] . 'px';
        }
        if (!empty($st['radius'])) {
            $css[] = 'border-radius:' . $st['radius'] . 'px';
        }
        if (isset($st['opacity']) && $st['opacity'] < 100) {
            $css[] = 'opacity:' . ($st['opacity'] / 100);
        }
        if (isset($st['scale']) && $st['scale'] != 100) {
            $css[] = 'zoom:' . ($st['scale'] / 100);
        }
        if (!empty($st['mt'])) {
            $css[] = 'margin-top:' . $st['mt'] . 'px';
        }
        if ($block['customcss'] !== '' && feature::enabled('customcss')) {
            $css[] = rtrim($block['customcss'], '; ');
        }
        if (!$block['visible']) {
            $classes[] = 'rpb-hidden';
        }
        return [
            'type' => $block['type'],
            'blockid' => (int) $block['id'],
            'classes' => implode(' ', $classes),
            'style' => implode(';', $css),
            'editing' => $this->editing,
            'isdark' => $tone === 'Dark',
        ];
    }

    /**
     * Image source for hero and image blocks: uploaded file, pending draft, or abstract artwork.
     *
     * @param array $block
     * @return array src, alt, isfile, missing
     */
    public function image(array $block): array {
        $c = $block['content'];
        $art = $block['art'] ?? ['kind' => 'Orbit', 'color' => 'Lime', 'seed' => 1];
        if (($c['imgsource'] ?? 'abstract') === 'file') {
            $url = !empty($c['draftitemid']) ? files::draft_url((int) $c['draftitemid']) : '';
            if ($url === '') {
                $url = files::url(files::AREA_BLOCK, (int) $block['id']);
            }
            if ($url !== '') {
                return ['src' => $url, 'alt' => $c['alt'] ?? '', 'isfile' => true, 'missing' => false];
            }
            return ['src' => art::data_uri($art['kind'], $art['color'], $art['seed']), 'alt' => '', 'isfile' => false,
                'missing' => $this->editing];
        }
        return ['src' => art::data_uri($art['kind'], $art['color'], $art['seed']), 'alt' => '', 'isfile' => false,
            'missing' => false];
    }

    /**
     * Image of a list item: pending upload, stored file, or '' when it has none.
     *
     * @param array $block
     * @param array $item
     * @return string URL or ''.
     */
    public function item_image(array $block, array $item): string {
        if (!empty($item['draftitemid'])) {
            $url = files::draft_url((int) $item['draftitemid']);
            if ($url !== '') {
                return $url;
            }
        }
        if (($item['image'] ?? '') === 'file' && !empty($item['key'])) {
            return files::item_url((int) $block['id'], (string) $item['key']);
        }
        return '';
    }

    /**
     * Render a whole page for the live view.
     *
     * @param array $live Result of page_manager::live().
     * @return string
     */
    public function render_page(array $live): string {
        $page = $live['page'];
        $regions = array_fill_keys(block_types::REGIONS, []);
        foreach ($live['blocks'] as $block) {
            if (!$block['visible']) {
                continue;
            }
            $region = $page['layout'] === 'sidebars' ? $block['region'] : 'main';
            $html = $this->render($block);
            if ($html !== '') {
                $regions[$region][] = ['w' => $block['style']['w'] ?? 12, 'html' => $html];
            }
        }
        return self::output()->render_from_template(self::C . '/view', [
            'pageid' => $page['id'],
            'layout' => $page['layout'],
            'sidebars' => $page['layout'] === 'sidebars',
            'main' => $regions['main'],
            'left' => $regions['left'],
            'right' => $regions['right'],
            'hasleft' => !empty($regions['left']),
            'hasright' => !empty($regions['right']),
            'customcss' => feature::enabled('customcss') ? $page['customcss'] : '',
            'title' => format_string($page['title'], true, ['context' => context_system::instance()]),
        ]);
    }
}
