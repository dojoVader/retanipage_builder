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

/**
 * Real Moodle blocks placed on builder pages.
 *
 * Every Moodle block on a builder page owns a row in block_instances, in the system context, on a page type no
 * Moodle page uses (so the block never shows up anywhere else) and with subpagepattern set to the builder page id.
 * The block plugin renders itself exactly as it does on the dashboard: get_content_for_output() and
 * core_renderer::block().
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class moodle_blocks {
    /** @var string Page type of builder block instances. */
    public const PAGETYPE = 'local-retanipage-builder-block';

    /** @var string Region name passed to the block renderer. */
    public const REGION = 'rpb-content';

    /** @var string Prefix of builder block types backed by a Moodle block plugin. */
    public const PREFIX = 'block_';

    /** @var int Seconds before an instance created for an unsaved page is removed. */
    private const ORPHAN_AGE = DAYSECS;

    /**
     * Block plugins offered in the builder, in palette order, with an icon path and default width.
     *
     * Only blocks that work in the system context without a course or instance configuration are listed.
     *
     * @var array
     */
    private const SUPPORTED = [
        'myoverview' => ['M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', 12],
        'timeline' => ['M12 7v5l3 2M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18', 6],
        'calendar_month' => ['M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', 6],
        'calendar_upcoming' => ['M4 6h16v14H4zM4 10h16M8 14h5', 4],
        'news_items' => ['M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M8 9h5M8 13h5', 6],
        'recentlyaccessedcourses' => ['M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 8v4l3 2', 12],
        'recentlyaccesseditems' => ['M4 6h16M4 12h16M4 18h10', 4],
        'starredcourses' => ['M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z', 12],
        'online_users' => ['M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 21a6 6 0 0 0-4-5.7', 4],
        'course_list' => ['M4 6h16M4 12h16M4 18h16', 4],
        'badges' => ['M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.5 14L7 22l5-3 5 3-1.5-8', 4],
        'login' => ['M15 3h4v18h-4M10 17l5-5-5-5M15 12H3', 4],
    ];

    /** @var array|null Request cache of available block names. */
    private static ?array $available = null;

    /**
     * Supported block plugins that are installed and enabled on this site.
     *
     * @return array name => [icon, width]
     */
    public static function available(): array {
        global $DB;
        if (self::$available === null) {
            $enabled = $DB->get_records_menu('block', ['visible' => 1], '', 'name, id');
            self::$available = [];
            foreach (self::SUPPORTED as $name => $meta) {
                if (isset($enabled[$name]) && block_load_class($name)) {
                    self::$available[$name] = $meta;
                }
            }
        }
        return self::$available;
    }

    /**
     * Block plugin name of a builder type, or null when the type is not a Moodle block.
     *
     * @param string $type
     * @return string|null
     */
    public static function blockname(string $type): ?string {
        return str_starts_with($type, self::PREFIX) ? substr($type, strlen(self::PREFIX)) : null;
    }

    /**
     * Get one of our instances, checking it belongs to the builder and to the expected block plugin.
     *
     * @param int $instanceid
     * @param string|null $blockname
     * @return \stdClass|null
     */
    public static function get_instance(int $instanceid, ?string $blockname = null): ?\stdClass {
        global $DB;
        if ($instanceid <= 0) {
            return null;
        }
        $params = ['id' => $instanceid, 'pagetypepattern' => self::PAGETYPE];
        if ($blockname !== null) {
            $params['blockname'] = $blockname;
        }
        return $DB->get_record('block_instances', $params) ?: null;
    }

    /**
     * Return a valid instance id for a block, creating the instance when it is missing.
     *
     * @param string $blockname
     * @param int $instanceid The id the builder block remembers (0 for a new block).
     * @param int $pageid Builder page id, 0 while the page has never been saved.
     * @return int
     */
    public static function ensure_instance(string $blockname, int $instanceid, int $pageid = 0): int {
        global $DB;
        if (!isset(self::available()[$blockname])) {
            throw new \invalid_parameter_exception('Block not available: ' . $blockname);
        }
        if ($instance = self::get_instance($instanceid, $blockname)) {
            if ($pageid && $instance->subpagepattern !== null && $instance->subpagepattern !== (string) $pageid) {
                // Owned by another builder page: never share, give this page its own copy.
                return self::copy_instance((int) $instance->id, $blockname, $pageid);
            }
            $subpage = $pageid ? (string) $pageid : null;
            if ($pageid && $instance->subpagepattern !== $subpage) {
                $DB->set_field('block_instances', 'subpagepattern', $subpage, ['id' => $instance->id]);
            }
            return (int) $instance->id;
        }
        return self::create_instance($blockname, $pageid);
    }

    /**
     * Create a block instance for a builder page.
     *
     * @param string $blockname
     * @param int $pageid
     * @return int
     */
    public static function create_instance(string $blockname, int $pageid): int {
        global $DB, $PAGE;
        $now = time();
        $record = (object) [
            'blockname' => $blockname,
            'parentcontextid' => context_system::instance()->id,
            'showinsubcontexts' => 0,
            'requiredbytheme' => 0,
            'pagetypepattern' => self::PAGETYPE,
            'subpagepattern' => $pageid ? (string) $pageid : null,
            'defaultregion' => self::REGION,
            'defaultweight' => 0,
            'configdata' => '',
            'timecreated' => $now,
            'timemodified' => $now,
        ];
        $record->id = $DB->insert_record('block_instances', $record);
        \core\context\block::instance($record->id);
        if ($block = block_instance($blockname, $record, $PAGE)) {
            $block->instance_create();
        }
        return (int) $record->id;
    }

    /**
     * Copy an instance (with its configuration) for another builder page.
     *
     * @param int $fromid
     * @param string $blockname
     * @param int $pageid
     * @return int New instance id.
     */
    public static function copy_instance(int $fromid, string $blockname, int $pageid): int {
        global $DB, $PAGE;
        $from = self::get_instance($fromid, $blockname);
        $newid = self::create_instance($blockname, $pageid);
        if ($from) {
            $DB->set_field('block_instances', 'configdata', $from->configdata, ['id' => $newid]);
            $new = $DB->get_record('block_instances', ['id' => $newid]);
            if ($block = block_instance($blockname, $new, $PAGE)) {
                $block->instance_copy($fromid);
            }
        }
        return $newid;
    }

    /**
     * Delete builder instances of a page that no builder block refers to any more.
     *
     * Instances still used by the published snapshot are kept, so the live page keeps working until the next publish.
     * Instances created while editing a page that was never saved are removed after a day.
     *
     * @param int $pageid
     * @param int[] $keep Instance ids still in use.
     */
    public static function cleanup(int $pageid, array $keep): void {
        global $DB;
        $keep = array_flip(array_map('intval', $keep));
        $instances = $DB->get_records('block_instances', [
            'pagetypepattern' => self::PAGETYPE,
            'subpagepattern' => (string) $pageid,
        ]);
        $select = 'pagetypepattern = :pagetype AND subpagepattern IS NULL AND timecreated < :old';
        $instances += $DB->get_records_select(
            'block_instances',
            $select,
            ['pagetype' => self::PAGETYPE, 'old' => time() - self::ORPHAN_AGE]
        );
        foreach ($instances as $instance) {
            if (!isset($keep[(int) $instance->id])) {
                blocks_delete_instance($instance);
            }
        }
    }

    /**
     * Delete every builder instance of a page.
     *
     * @param int $pageid
     */
    public static function delete_page_instances(int $pageid): void {
        global $DB;
        $instances = $DB->get_records('block_instances', [
            'pagetypepattern' => self::PAGETYPE,
            'subpagepattern' => (string) $pageid,
        ]);
        foreach ($instances as $instance) {
            blocks_delete_instance($instance);
        }
    }

    /**
     * Delete every builder instance (plugin uninstall).
     */
    public static function delete_all(): void {
        global $DB;
        foreach ($DB->get_records('block_instances', ['pagetypepattern' => self::PAGETYPE]) as $instance) {
            blocks_delete_instance($instance);
        }
    }

    /**
     * Render a block with the current page, as on a normal Moodle page. Its JavaScript goes to $PAGE->requires.
     *
     * @param \stdClass $instance
     * @param bool $showheader
     * @return string Empty when the block has nothing to show to this user.
     */
    public static function render(\stdClass $instance, bool $showheader): string {
        global $PAGE, $OUTPUT;
        $block = block_instance($instance->blockname, $instance, $PAGE);
        if (!$block) {
            return '';
        }
        $instance->visible = $instance->visible ?? 1;
        $instance->blockpositionid = $instance->blockpositionid ?? null;
        $bc = $block->get_content_for_output($OUTPUT);
        if (!$bc) {
            return '';
        }
        if (!$showheader) {
            $bc->title = '';
            $bc->arialabel = $bc->arialabel ?: get_string('pluginname', 'block_' . $instance->blockname);
        }
        $bc->controls = [];
        return $OUTPUT->block($bc, self::REGION);
    }

    /**
     * Render a block on its own temporary page and collect the JavaScript it needs.
     *
     * Used by the builder, which inserts the HTML into the canvas and then runs the JavaScript, the same way the
     * fragment API works. A separate page per block keeps each block's JavaScript apart, so the canvas can run it
     * again whenever the block is shown again.
     *
     * @param \stdClass $instance
     * @param bool $showheader
     * @return array{html: string, js: string}
     */
    public static function render_isolated(\stdClass $instance, bool $showheader): array {
        global $PAGE, $OUTPUT;
        $savedpage = $PAGE;
        $savedoutput = $OUTPUT;
        $page = new \moodle_page();
        $page->set_context(context_system::instance());
        $page->set_url('/local/retanipage_builder/edit.php');
        $page->set_pagelayout('embedded');
        $page->set_pagetype(self::PAGETYPE);
        $PAGE = $page;
        $OUTPUT = $page->get_renderer('core');
        try {
            // The header has to run before JavaScript can be collected; its output is not needed.
            ob_start();
            $OUTPUT->header();
            ob_end_clean();
            $page->start_collecting_javascript_requirements();
            $html = self::render($instance, $showheader);
            // Raw JavaScript for core/templates runTemplateJS(), which refuses script tags (core/fragment strips them too).
            $js = preg_replace('#<script[^>]*>|</script>#i', '', $page->requires->get_end_code());
        } finally {
            $PAGE = $savedpage;
            $OUTPUT = $savedoutput;
        }
        return ['html' => $html, 'js' => $js];
    }
}
