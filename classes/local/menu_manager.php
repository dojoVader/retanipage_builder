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

use core\url as moodle_url;

/**
 * Menus, menu trees (adjacency list) and mega menu settings.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class menu_manager {
    /** @var string[] Menu locations. */
    public const LOCATIONS = ['header', 'footer', 'sidebar'];

    /** @var int Deepest level the tree supports: 0 top, 1 column heading, 2 link. */
    public const MAX_LEVEL = 2;

    /** @var array Mega menu defaults (DB field => value). */
    private const MEGA_DEFAULTS = [
        'enabled' => 0, 'cols' => 3, 'heading' => '', 'description' => '', 'footerlabel' => '', 'footerpageid' => 0,
        'footerurl' => '', 'imgenabled' => 1, 'imgposition' => 'right', 'imgratio' => '4:5', 'imgfit' => 'cover',
        'imgsource' => 'abstract', 'artkind' => 'Orbit', 'artcolor' => 'Lime', 'artseed' => 3, 'imgalt' => '',
        'capheading' => '', 'captext' => '', 'ctalabel' => '', 'ctapageid' => 0, 'ctaurl' => '',
    ];

    /**
     * All menus.
     *
     * @return array
     */
    public static function menus(): array {
        global $DB;
        return array_values(array_map(fn($m) => self::export_menu($m), $DB->get_records('local_retani_menu', null, 'id')));
    }

    /**
     * Menu fields for the client.
     *
     * @param \stdClass $menu
     * @return array
     */
    private static function export_menu(\stdClass $menu): array {
        return [
            'id' => (int) $menu->id,
            'name' => $menu->name,
            'handle' => $menu->handle,
            'location' => $menu->location,
            'enabled' => !empty($menu->enabled),
            'maxdepth' => (int) $menu->maxdepth,
        ];
    }

    /**
     * Load a menu by handle, creating the main menu if needed.
     *
     * @param string $handle
     * @return \stdClass|null
     */
    public static function get_menu(string $handle): ?\stdClass {
        global $DB;
        $menu = $DB->get_record('local_retani_menu', ['handle' => $handle]);
        if (!$menu && $handle === 'main') {
            $now = time();
            $id = $DB->insert_record('local_retani_menu', (object) ['name' => get_string(
                'defaultmenuname',
                'local_retanipage_builder'
            ), 'handle' => 'main', 'location' => 'header', 'enabled' => 1, 'maxdepth' => 3,
                'timecreated' => $now, 'timemodified' => $now]);
            $menu = $DB->get_record('local_retani_menu', ['id' => $id]);
        }
        return $menu ?: null;
    }

    /**
     * Mega settings in the client shape.
     *
     * @param \stdClass|null $mega
     * @return array
     */
    private static function export_mega(?\stdClass $mega): array {
        $out = [];
        foreach (self::MEGA_DEFAULTS as $key => $default) {
            $value = $mega->$key ?? $default;
            $out[$key] = is_int($default) ? (int) $value : (string) $value;
        }
        $out['enabled'] = !empty($out['enabled']);
        $out['imgenabled'] = !empty($out['imgenabled']);
        $out['draftitemid'] = 0;
        $out['imageurl'] = $mega ? files::url(files::AREA_MEGA, (int) $mega->navitemid) : '';
        return $out;
    }

    /**
     * Menu tree in the client shape.
     *
     * @param int $menuid
     * @return array
     */
    public static function get_tree(int $menuid): array {
        global $DB;
        $items = $DB->get_records('local_retani_navitem', ['menuid' => $menuid], 'depth, sortorder, id');
        $megas = $items ? $DB->get_records_list('local_retani_mega', 'navitemid', array_keys($items)) : [];
        $megabyitem = [];
        foreach ($megas as $mega) {
            $megabyitem[$mega->navitemid] = $mega;
        }
        $nodes = [];
        foreach ($items as $item) {
            $nodes[$item->id] = [
                'id' => (int) $item->id,
                'label' => $item->label,
                'linktype' => $item->linktype,
                'pageid' => (int) $item->pageid,
                'url' => (string) $item->url,
                'newtab' => !empty($item->newtab),
                'visible' => !empty($item->visible),
                'description' => (string) $item->description,
                'thumbenabled' => !empty($item->thumbenabled),
                'thumbart' => art::kind($item->thumbart),
                'thumbcolor' => art::color($item->thumbcolor),
                'thumbseed' => art::seed($item->thumbseed ?: 3),
                'mega' => $item->depth == 0 ? self::export_mega($megabyitem[$item->id] ?? null) : null,
                'children' => [],
                'parentid' => (int) $item->parentid,
            ];
        }
        $bychildren = [];
        foreach ($nodes as $id => $node) {
            $bychildren[$node['parentid']][] = $id;
        }
        $build = function (int $parentid) use (&$build, $nodes, $bychildren): array {
            $out = [];
            foreach ($bychildren[$parentid] ?? [] as $id) {
                $node = $nodes[$id];
                unset($node['parentid']);
                $node['children'] = $build($id);
                $out[] = $node;
            }
            return $out;
        };
        return $build(0);
    }

    /**
     * Pages that menu items can link to.
     *
     * @return array
     */
    public static function page_options(): array {
        global $DB;
        $pages = $DB->get_records('local_retani_page', ['deleted' => 0], 'title', 'id, title, slug, status');
        return array_values(array_map(fn($p) => ['id' => (int) $p->id, 'title' => $p->title, 'slug' => $p->slug,
            'status' => $p->status], $pages));
    }

    /**
     * Validate a page id.
     *
     * @param mixed $pageid
     * @param array $validpages id => true
     * @return int|null
     */
    private static function page_or_null($pageid, array $validpages): ?int {
        $pageid = (int) $pageid;
        return isset($validpages[$pageid]) ? $pageid : null;
    }

    /**
     * Save a menu and its tree.
     *
     * @param array $menudata id, name, handle, location, enabled, maxdepth (id 0 creates a menu)
     * @param array $tree Nodes in the client shape.
     * @return array menu, tree, menus
     */
    public static function save(array $menudata, array $tree): array {
        global $DB;
        $now = time();
        $menuid = (int) ($menudata['id'] ?? 0);
        $name = \core_text::substr(trim(clean_param((string) ($menudata['name'] ?? ''), PARAM_TEXT)), 0, 255);
        $handle = \core_text::substr(clean_param(str_replace('-', '_', page_manager::slugify((string)
            ($menudata['handle'] ?? $name))), PARAM_ALPHANUMEXT), 0, 60);
        if ($name === '' || $handle === '') {
            throw new \moodle_exception('errormenuname', 'local_retanipage_builder');
        }
        if ($DB->record_exists_select('local_retani_menu', 'handle = ? AND id <> ?', [$handle, $menuid])) {
            throw new \moodle_exception('errorhandletaken', 'local_retanipage_builder', '', $handle);
        }
        $menu = (object) [
            'name' => $name,
            'handle' => $handle,
            'location' => in_array($menudata['location'] ?? '', self::LOCATIONS, true) ? $menudata['location'] : 'header',
            'enabled' => !empty($menudata['enabled']) ? 1 : 0,
            'maxdepth' => max(1, min(3, (int) ($menudata['maxdepth'] ?? 3))),
            'timemodified' => $now,
        ];
        if (!$menuid && !feature::enabled('multimenu') && $DB->record_exists('local_retani_menu', [])) {
            // One menu is free; more menus are an optional feature.
            throw new \moodle_exception('featureunavailable', 'local_retanipage_builder');
        }
        $transaction = $DB->start_delegated_transaction();
        if ($menuid) {
            $DB->get_record('local_retani_menu', ['id' => $menuid], 'id', MUST_EXIST);
            $menu->id = $menuid;
            $DB->update_record('local_retani_menu', $menu);
        } else {
            $menu->timecreated = $now;
            $menuid = $DB->insert_record('local_retani_menu', $menu);
        }
        $maxlevel = min(self::MAX_LEVEL, $menu->maxdepth - 1);

        $existing = $DB->get_records_menu('local_retani_navitem', ['menuid' => $menuid], '', 'id, id AS nid');
        $validpages = array_fill_keys(array_column(self::page_options(), 'id'), true);
        $kept = [];
        $save = function (
            array $nodes,
            ?int $parentid,
            int $depth
        ) use (
            &$save,
            &$kept,
            $existing,
            $menuid,
            $maxlevel,
            $validpages,
            $now,
            $DB
) {
            foreach (array_values($nodes) as $index => $node) {
                if (!is_array($node)) {
                    continue;
                }
                $linktype = in_array($node['linktype'] ?? '', ['page', 'url', 'none'], true) ? $node['linktype'] : 'page';
                $label = \core_text::substr(trim(clean_param((string) ($node['label'] ?? ''), PARAM_TEXT)), 0, 255);
                $record = (object) [
                    'menuid' => $menuid,
                    'parentid' => $parentid,
                    'depth' => $depth,
                    'sortorder' => $index,
                    'label' => $label !== '' ? $label : get_string('untitled', 'local_retanipage_builder'),
                    'linktype' => $linktype,
                    'pageid' => $linktype === 'page' ? self::page_or_null($node['pageid'] ?? 0, $validpages) : null,
                    'url' => $linktype === 'url' ? block_data::clean_url($node['url'] ?? '') : null,
                    'newtab' => !empty($node['newtab']) ? 1 : 0,
                    'visible' => !array_key_exists('visible', $node) || !empty($node['visible']) ? 1 : 0,
                    'description' => \core_text::substr(clean_param((string) ($node['description'] ?? ''), PARAM_TEXT), 0, 500),
                    'thumbenabled' => !empty($node['thumbenabled']) ? 1 : 0,
                    'thumbart' => art::kind($node['thumbart'] ?? null),
                    'thumbcolor' => art::color($node['thumbcolor'] ?? null),
                    'thumbseed' => art::seed($node['thumbseed'] ?? 3),
                    'timemodified' => $now,
                ];
                $id = is_numeric($node['id'] ?? null) ? (int) $node['id'] : 0;
                if ($id && isset($existing[$id])) {
                    $record->id = $id;
                    $DB->update_record('local_retani_navitem', $record);
                } else {
                    $record->timecreated = $now;
                    $id = $DB->insert_record('local_retani_navitem', $record);
                }
                $kept[] = $id;
                if ($depth === 0) {
                    if (feature::enabled('megamenu')) {
                        self::save_mega($id, is_array($node['mega'] ?? null) ? $node['mega'] : [], $validpages, $now);
                    }
                    // Without the feature, stored mega menu settings are left as they are.
                } else {
                    $DB->delete_records('local_retani_mega', ['navitemid' => $id]);
                    files::delete(files::AREA_MEGA, $id);
                }
                $children = is_array($node['children'] ?? null) ? $node['children'] : [];
                if ($depth < $maxlevel) {
                    $save($children, $id, $depth + 1);
                }
            }
        };
        $save($tree, null, 0);

        $removed = array_diff(array_map('intval', array_keys($existing)), $kept);
        if ($removed) {
            $DB->delete_records_list('local_retani_mega', 'navitemid', $removed);
            $DB->delete_records_list('local_retani_navitem', 'id', $removed);
            foreach ($removed as $id) {
                files::delete(files::AREA_MEGA, $id);
            }
        }
        $transaction->allow_commit();
        $menurecord = $DB->get_record('local_retani_menu', ['id' => $menuid], '*', MUST_EXIST);
        return ['menu' => self::export_menu($menurecord), 'tree' => self::get_tree($menuid), 'menus' => self::menus()];
    }

    /**
     * Upsert the mega menu row of a top-level item.
     *
     * @param int $navitemid
     * @param array $raw
     * @param array $validpages
     * @param int $now
     */
    private static function save_mega(int $navitemid, array $raw, array $validpages, int $now): void {
        global $DB;
        $choice = fn($value, array $options, string $default) => in_array($value, $options, true) ? $value : $default;
        $text = fn($key, $len) => \core_text::substr(clean_param((string) ($raw[$key] ?? ''), PARAM_TEXT), 0, $len);
        $record = (object) [
            'navitemid' => $navitemid,
            'enabled' => !empty($raw['enabled']) ? 1 : 0,
            'cols' => $choice((int) ($raw['cols'] ?? 3), [2, 3, 4], 3),
            'heading' => $text('heading', 255),
            'description' => $text('description', 2000),
            'footerlabel' => $text('footerlabel', 255),
            'footerpageid' => self::page_or_null($raw['footerpageid'] ?? 0, $validpages),
            'footerurl' => block_data::clean_url($raw['footerurl'] ?? ''),
            'imgenabled' => !array_key_exists('imgenabled', $raw) || !empty($raw['imgenabled']) ? 1 : 0,
            'imgposition' => $choice($raw['imgposition'] ?? '', ['left', 'right', 'top'], 'right'),
            'imgratio' => $choice($raw['imgratio'] ?? '', ['16:9', '4:3', '1:1', '4:5'], '4:5'),
            'imgfit' => $choice($raw['imgfit'] ?? '', ['cover', 'contain'], 'cover'),
            'imgsource' => $choice($raw['imgsource'] ?? '', ['abstract', 'file'], 'abstract'),
            'artkind' => art::kind($raw['artkind'] ?? null),
            'artcolor' => art::color($raw['artcolor'] ?? null),
            'artseed' => art::seed($raw['artseed'] ?? 3),
            'imgalt' => $text('imgalt', 255),
            'capheading' => $text('capheading', 255),
            'captext' => $text('captext', 2000),
            'ctalabel' => $text('ctalabel', 100),
            'ctapageid' => self::page_or_null($raw['ctapageid'] ?? 0, $validpages),
            'ctaurl' => block_data::clean_url($raw['ctaurl'] ?? ''),
            'timemodified' => $now,
        ];
        if ($existing = $DB->get_record('local_retani_mega', ['navitemid' => $navitemid], 'id')) {
            $record->id = $existing->id;
            $DB->update_record('local_retani_mega', $record);
        } else {
            $DB->insert_record('local_retani_mega', $record);
        }
        if (!empty($raw['draftitemid'])) {
            files::save_draft((int) $raw['draftitemid'], files::AREA_MEGA, $navitemid);
        }
    }

    /**
     * Link of a node or mega target: a page link, a URL, or ''.
     *
     * @param int|null $pageid
     * @param string $url
     * @param array $pages Viewable pages, id => record.
     * @return string|null Null when the target page is not viewable.
     */
    private static function href(?int $pageid, string $url, array $pages): ?string {
        if ($pageid) {
            return isset($pages[$pageid]) ? page_manager::view_url($pages[$pageid])->out(false) : null;
        }
        return block_data::absolute_url($url);
    }

    /**
     * The menu a theme shows in a location (header, footer or sidebar): the enabled menu with that location, the
     * "main" menu first when there are several.
     *
     * @param string $location
     * @return array|null export_for_template() data, or null when there is no enabled menu there or it has no items
     *     this user can see.
     */
    public static function export_for_location(string $location): ?array {
        global $DB;
        $menus = $DB->get_records('local_retani_menu', ['location' => $location, 'enabled' => 1], 'id', 'id, handle');
        usort($menus, fn($a, $b) => ($b->handle === 'main') <=> ($a->handle === 'main'));
        foreach ($menus as $menu) {
            $data = self::export_for_template($menu->handle);
            if ($data && $data['items']) {
                return $data;
            }
        }
        return null;
    }

    /**
     * Menu data for the theme's menu template. Hidden items and pages the user cannot open are left out.
     *
     * @param string $handle
     * @return array|null Null when the menu does not exist or is disabled.
     */
    public static function export_for_template(string $handle): ?array {
        global $DB;
        $menu = $DB->get_record('local_retani_menu', ['handle' => $handle]);
        if (!$menu || !$menu->enabled) {
            return null;
        }
        $pages = [];
        foreach ($DB->get_records('local_retani_page', ['deleted' => 0, 'status' => 'published']) as $page) {
            if (page_manager::can_view($page)) {
                $pages[$page->id] = $page;
            }
        }
        $build = function (array $nodes, int $depth) use (&$build, $pages): array {
            $out = [];
            foreach ($nodes as $node) {
                if (!$node['visible']) {
                    continue;
                }
                $href = $node['linktype'] === 'none' ? '' : self::href(
                    $node['linktype'] === 'page' ? $node['pageid'] : null,
                    $node['url'],
                    $pages
                );
                if ($href === null) {
                    continue;
                }
                $children = $build($node['children'], $depth + 1);
                $out[] = [
                    'id' => $node['id'],
                    'label' => format_string($node['label']),
                    'href' => $href,
                    'haslink' => $href !== '',
                    'newtab' => $node['newtab'],
                    'description' => $node['description'],
                    'thumb' => $node['thumbenabled']
                        ? art::data_uri($node['thumbart'], $node['thumbcolor'], $node['thumbseed']) : '',
                    'children' => $children,
                    'haschildren' => !empty($children),
                ];
            }
            return $out;
        };
        $tree = self::get_tree((int) $menu->id);
        $items = $build($tree, 0);
        foreach ($tree as $node) {
            foreach ($items as &$item) {
                if ($item['id'] !== $node['id'] || empty($node['mega']['enabled']) || !feature::enabled('megamenu')) {
                    continue;
                }
                $m = $node['mega'];
                $columns = [];
                foreach ($item['children'] as $child) {
                    $columns[] = $child['haschildren'] ? ['title' => $child['label'], 'hastitle' => true, 'links' =>
                        $child['children']] : ['hastitle' => false, 'links' => [$child]];
                }
                $image = $m['imgsource'] === 'file' && $m['imageurl'] !== '' ? $m['imageurl']
                    : art::data_uri($m['artkind'], $m['artcolor'], $m['artseed']);
                $item['mega'] = [
                    'cols' => $m['cols'],
                    'heading' => $m['heading'],
                    'description' => $m['description'],
                    'hashead' => $m['heading'] !== '' || $m['description'] !== '',
                    'columns' => $columns,
                    'imgenabled' => $m['imgenabled'],
                    'imgposition' => $m['imgposition'],
                    'ratio' => $m['imgposition'] === 'top' ? '4 / 1' : str_replace(':', ' / ', $m['imgratio']),
                    'fit' => $m['imgfit'],
                    'image' => $image,
                    'alt' => $m['imgalt'],
                    'capheading' => $m['capheading'],
                    'captext' => $m['captext'],
                    'hascaption' => $m['capheading'] !== '' || $m['captext'] !== '' || $m['ctalabel'] !== '',
                    'ctalabel' => $m['ctalabel'],
                    'ctahref' => self::href($m['ctapageid'] ?: null, $m['ctaurl'], $pages) ?? '',
                    'footerlabel' => $m['footerlabel'],
                    'footerhref' => self::href($m['footerpageid'] ?: null, $m['footerurl'], $pages) ?? '',
                ];
                $item['ismega'] = true;
            }
            unset($item);
        }
        return ['name' => $menu->name, 'handle' => $menu->handle, 'location' => $menu->location, 'items' => $items,
            'url' => (new moodle_url('/'))->out(false)];
    }
}
