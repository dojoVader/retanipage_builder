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
use local_retanipage_builder\event\page_created;
use local_retanipage_builder\event\page_deleted;
use local_retanipage_builder\event\page_updated;
use local_retanipage_builder\route\controller\page_controller;

/**
 * Pages: CRUD, slugs, access rules, revisions, duplicate, delete, import and export.
 *
 * The blocks table holds the working copy that the builder edits. Publishing stores a revision and points
 * currentrevisionid at it; the live page is rendered from that revision, so "Save draft" never changes what
 * learners see on a published page.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class page_manager {
    /** @var string[] Page statuses. */
    public const STATUSES = ['draft', 'published', 'archived'];

    /** @var string[] Page layouts. */
    public const LAYOUTS = ['standard', 'fullwidth', 'sidebars'];

    /** @var string[] Access modes shown in the builder. */
    public const ACCESS_MODES = ['everyone', 'loggedin', 'restricted'];

    /** @var int Maximum number of rows accepted by one import. */
    public const IMPORT_LIMIT = 500;

    /**
     * Turn any text into a URL slug.
     *
     * @param string $text
     * @return string
     */
    public static function slugify(string $text): string {
        $text = \core_text::strtolower(trim($text));
        $text = \core_text::specialtoascii($text);
        $text = preg_replace('/[^a-z0-9]+/', '-', $text);
        return \core_text::substr(trim($text, '-'), 0, 200);
    }

    /**
     * Load a page that is not deleted.
     *
     * @param int $id
     * @return \stdClass
     */
    public static function get_page(int $id): \stdClass {
        global $DB;
        return $DB->get_record('local_retani_page', ['id' => $id, 'deleted' => 0], '*', MUST_EXIST);
    }

    /**
     * Find a live page by slug.
     *
     * @param string $slug
     * @return \stdClass|null
     */
    public static function get_by_slug(string $slug): ?\stdClass {
        global $DB;
        return $DB->get_record('local_retani_page', ['slug' => $slug, 'deleted' => 0]) ?: null;
    }

    /**
     * Whether a slug is used by another page that is not deleted.
     *
     * @param string $slug
     * @param int $excludeid
     * @return bool
     */
    public static function slug_taken(string $slug, int $excludeid = 0): bool {
        global $DB;
        return $DB->record_exists_select(
            'local_retani_page',
            'slug = :slug AND deleted = 0 AND id <> :id',
            ['slug' => $slug, 'id' => $excludeid]
        );
    }

    /**
     * A free slug based on $slug, adding -2, -3... when needed.
     *
     * @param string $slug
     * @param int $excludeid
     * @return string
     */
    public static function unique_slug(string $slug, int $excludeid = 0): string {
        $slug = $slug !== '' ? $slug : 'page';
        $candidate = $slug;
        $n = 2;
        while (self::slug_taken($candidate, $excludeid)) {
            $candidate = $slug . '-' . $n++;
        }
        return $candidate;
    }

    /**
     * Deleted pages keep their slug until someone needs it; then the deleted page's slug is renamed.
     *
     * @param string $slug
     */
    private static function release_slug(string $slug): void {
        global $DB;
        $old = $DB->get_records('local_retani_page', ['slug' => $slug, 'deleted' => 1], '', 'id');
        foreach ($old as $page) {
            $DB->set_field(
                'local_retani_page',
                'slug',
                \core_text::substr($slug, 0, 200) . '--deleted-' . $page->id,
                ['id' => $page->id]
            );
        }
    }

    /**
     * Access rules of a page in the builder shape.
     *
     * @param int $pageid
     * @return array mode, roles[], cohorts[], guest
     */
    public static function get_access(int $pageid): array {
        global $DB;
        $access = ['mode' => 'everyone', 'roles' => [], 'cohorts' => [], 'guest' => false];
        foreach ($DB->get_records('local_retani_pageperm', ['pageid' => $pageid], 'id') as $rule) {
            if ($rule->targettype === 'loggedin') {
                $access['mode'] = 'loggedin';
            } else {
                if ($access['mode'] === 'everyone') {
                    $access['mode'] = 'restricted';
                }
                if ($rule->targettype === 'role') {
                    $access['roles'][] = (int) $rule->targetid;
                } else if ($rule->targettype === 'cohort') {
                    $access['cohorts'][] = (int) $rule->targetid;
                } else if ($rule->targettype === 'guest') {
                    $access['guest'] = true;
                }
            }
        }
        return $access;
    }

    /**
     * Validate access rules from the client.
     *
     * @param array $raw
     * @return array
     */
    public static function normalise_access(array $raw): array {
        global $DB;
        $mode = in_array($raw['mode'] ?? '', self::ACCESS_MODES, true) ? $raw['mode'] : 'everyone';
        $access = ['mode' => $mode, 'roles' => [], 'cohorts' => [], 'guest' => false];
        if ($mode === 'restricted') {
            $roles = array_map('intval', (array) ($raw['roles'] ?? []));
            $cohorts = array_map('intval', (array) ($raw['cohorts'] ?? []));
            $access['roles'] = $roles ? array_values(array_keys($DB->get_records_list('role', 'id', $roles, '', 'id'))) : [];
            $access['cohorts'] = $cohorts ? array_values(array_keys($DB->get_records_list('cohort', 'id', $cohorts, '', 'id')))
                : [];
            $access['guest'] = !empty($raw['guest']);
        }
        return $access;
    }

    /**
     * Store access rules.
     *
     * @param int $pageid
     * @param array $access Normalised access.
     */
    private static function set_access(int $pageid, array $access): void {
        global $DB;
        $DB->delete_records('local_retani_pageperm', ['pageid' => $pageid]);
        $rows = [];
        if ($access['mode'] === 'loggedin') {
            $rows[] = ['loggedin', null];
        } else if ($access['mode'] === 'restricted') {
            foreach ($access['roles'] as $id) {
                $rows[] = ['role', $id];
            }
            foreach ($access['cohorts'] as $id) {
                $rows[] = ['cohort', $id];
            }
            if ($access['guest']) {
                $rows[] = ['guest', null];
            }
        }
        foreach ($rows as [$type, $id]) {
            $DB->insert_record('local_retani_pageperm', (object) ['pageid' => $pageid, 'targettype' => $type, 'targetid' => $id]);
        }
    }

    /**
     * Whether the current user may manage pages.
     *
     * @return bool
     */
    public static function can_manage(): bool {
        return has_capability('local/retanipage_builder:managepages', context_system::instance());
    }

    /**
     * Whether a user matches access rules. Managers always match.
     *
     * @param array $access
     * @param int|null $userid
     * @return bool
     */
    public static function user_matches_access(array $access, ?int $userid = null): bool {
        global $USER, $CFG;
        require_once($CFG->dirroot . '/cohort/lib.php');
        $userid = $userid ?? (int) $USER->id;
        if (
            $access['mode'] === 'everyone' || has_capability(
                'local/retanipage_builder:managepages',
                context_system::instance(),
                $userid
            )
        ) {
            return true;
        }
        $realuser = $userid && !isguestuser($userid);
        if ($access['mode'] === 'loggedin') {
            return $realuser;
        }
        if ($access['guest'] && !$realuser) {
            return true;
        }
        if (!$realuser) {
            return false;
        }
        foreach ($access['roles'] as $roleid) {
            if (user_has_role_assignment($userid, $roleid)) {
                return true;
            }
        }
        foreach ($access['cohorts'] as $cohortid) {
            if (cohort_is_member($cohortid, $userid)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Whether a page can be opened by the current user. Draft and archived pages are only for managers.
     *
     * @param \stdClass $page
     * @return bool
     */
    public static function can_view(\stdClass $page): bool {
        if (!empty($page->deleted)) {
            return false;
        }
        if (self::can_manage()) {
            return true;
        }
        if ($page->status !== 'published') {
            return false;
        }
        return self::user_matches_access(self::live($page)['access']);
    }

    /**
     * Short label for the "Visible to" column.
     *
     * @param array $access
     * @return string
     */
    public static function access_label(array $access): string {
        return get_string('access_' . $access['mode'], 'local_retanipage_builder');
    }

    /**
     * Page fields in the builder shape.
     *
     * @param \stdClass $page
     * @return array
     */
    public static function export_page(\stdClass $page): array {
        return [
            'id' => (int) $page->id,
            'title' => $page->title,
            'slug' => $page->slug,
            'status' => $page->status,
            'summary' => (string) $page->summary,
            'layout' => $page->layout,
            'seotitle' => (string) $page->seotitle,
            'seodescription' => (string) $page->seodescription,
            'noindex' => !empty($page->noindex),
            'customcss' => (string) $page->customcss,
            'access' => self::get_access((int) $page->id),
        ];
    }

    /**
     * Working copy blocks of a page, ordered by region then position.
     *
     * @param int $pageid
     * @return array
     */
    public static function get_blocks(int $pageid): array {
        global $DB;
        $out = [];
        $records = $DB->get_records('local_retani_block', ['pageid' => $pageid], 'sortorder, id');
        foreach ($records as $record) {
            if ($block = block_data::from_record($record)) {
                unset($block['clientid'], $block['content']['draftitemid']);
                if (($block['content']['imgsource'] ?? '') === 'file') {
                    // Preview for the builder inspector; ignored by normalise() when saved back.
                    $block['content']['imageurl'] = files::url(files::AREA_BLOCK, (int) $block['id']);
                }
                if (empty($block['locked'])) {
                    foreach (array_keys(block_types::get($block['type'])->list_schemas()) as $list) {
                        foreach ($block['content'][$list] as $n => $item) {
                            unset($block['content'][$list][$n]['draftitemid']);
                            if (($item['image'] ?? '') === 'file') {
                                $block['content'][$list][$n]['imageurl'] = files::item_url((int) $block['id'], $item['key']);
                            }
                        }
                    }
                }
                $out[] = $block;
            }
        }
        return $out;
    }

    /**
     * Build the snapshot stored in revisions.
     *
     * @param array $page Page in the builder shape.
     * @param array $blocks Blocks in the client shape.
     * @return array
     */
    private static function snapshot(array $page, array $blocks): array {
        $fields = ['title', 'slug', 'summary', 'layout', 'seotitle', 'seodescription', 'noindex', 'customcss'];
        $clean = [];
        foreach ($blocks as $block) {
            unset($block['clientid']);
            $block['content'] = block_data::strip_transient($block['content']);
            $clean[] = $block;
        }
        return [
            'page' => array_intersect_key($page, array_flip($fields)),
            'access' => $page['access'],
            'blocks' => $clean,
        ];
    }

    /**
     * Decode a revision snapshot.
     *
     * @param int $revisionid
     * @return array|null
     */
    public static function get_snapshot(int $revisionid): ?array {
        global $DB;
        $snapshot = $DB->get_field('local_retani_pagerev', 'snapshot', ['id' => $revisionid]);
        $data = $snapshot ? json_decode($snapshot, true) : null;
        return is_array($data) ? $data : null;
    }

    /**
     * The content learners see: the published revision when there is one, else the working copy.
     *
     * @param \stdClass $page
     * @param bool $preview Managers can preview the working copy.
     * @return array page, access, blocks
     */
    public static function live(\stdClass $page, bool $preview = false): array {
        $working = self::export_page($page);
        if (
            !$preview && $page->status === 'published' && $page->currentrevisionid &&
                ($snapshot = self::get_snapshot((int) $page->currentrevisionid))
        ) {
            $blocks = [];
            foreach ($snapshot['blocks'] ?? [] as $raw) {
                try {
                    $blocks[] = block_data::normalise($raw);
                } catch (\invalid_parameter_exception $e) {
                    continue;
                }
            }
            $pagedata = array_merge($working, array_intersect_key($snapshot['page'] ?? [], $working));
            $pagedata['slug'] = $page->slug;
            return ['page' => $pagedata, 'access' => self::normalise_access($snapshot['access'] ?? []), 'blocks' => $blocks];
        }
        return ['page' => $working, 'access' => $working['access'], 'blocks' => self::get_blocks((int) $page->id)];
    }

    /**
     * Whether the working copy differs from the published revision.
     *
     * @param \stdClass $page
     * @return bool
     */
    public static function has_unpublished_changes(\stdClass $page): bool {
        if ($page->status !== 'published' || !$page->currentrevisionid) {
            return false;
        }
        $published = self::get_snapshot((int) $page->currentrevisionid);
        $working = self::snapshot(self::export_page($page), self::get_blocks((int) $page->id));
        return json_encode($published) !== json_encode($working);
    }

    /**
     * Store a revision.
     *
     * @param int $pageid
     * @param array $snapshot
     * @param string $note
     * @return int Revision id.
     */
    private static function add_revision(int $pageid, array $snapshot, string $note): int {
        global $DB, $USER;
        $max = (int) $DB->get_field_sql('SELECT MAX(revision) FROM {local_retani_pagerev} WHERE pageid = ?', [$pageid]);
        return $DB->insert_record('local_retani_pagerev', (object) [
            'pageid' => $pageid,
            'revision' => $max + 1,
            'title' => \core_text::substr($snapshot['page']['title'], 0, 255),
            'snapshot' => json_encode($snapshot),
            'note' => \core_text::substr($note, 0, 255),
            'userid' => $USER->id,
            'timecreated' => time(),
        ]);
    }

    /**
     * Validate page fields from the builder.
     *
     * @param array $raw
     * @param int $pageid
     * @return array
     */
    private static function normalise_page(array $raw, int $pageid): array {
        $title = \core_text::substr(trim(clean_param((string) ($raw['title'] ?? ''), PARAM_TEXT)), 0, 255);
        if ($title === '') {
            throw new \moodle_exception('errortitlerequired', 'local_retanipage_builder');
        }
        $slug = self::slugify((string) ($raw['slug'] ?? ''));
        if ($slug === '') {
            // No slug typed: derive one from the title, made unique, rather than failing.
            $slug = self::unique_slug(self::slugify($title) ?: 'page', $pageid);
        } else if (self::slug_taken($slug, $pageid)) {
            throw new \moodle_exception('errorslugtaken', 'local_retanipage_builder', '', $slug);
        }
        return [
            'title' => $title,
            'slug' => $slug,
            'summary' => \core_text::substr(clean_param((string) ($raw['summary'] ?? ''), PARAM_TEXT), 0, 2000),
            'layout' => in_array($raw['layout'] ?? '', self::LAYOUTS, true) ? $raw['layout'] : 'standard',
            'seotitle' => \core_text::substr(clean_param((string) ($raw['seotitle'] ?? ''), PARAM_TEXT), 0, 255),
            'seodescription' => \core_text::substr(clean_param((string) ($raw['seodescription'] ?? ''), PARAM_TEXT), 0, 320),
            'noindex' => !empty($raw['noindex']),
            'customcss' => css::stylesheet($raw['customcss'] ?? ''),
            'access' => self::normalise_access(is_array($raw['access'] ?? null) ? $raw['access'] : []),
        ];
    }

    /**
     * Block ids referenced by the published revision.
     *
     * @param \stdClass $page
     * @return int[]
     */
    private static function published_block_ids(\stdClass $page): array {
        return array_map(fn($b) => (int) ($b['id'] ?? 0), self::published_blocks($page));
    }

    /**
     * Blocks of the published revision.
     *
     * @param \stdClass $page
     * @return array
     */
    private static function published_blocks(\stdClass $page): array {
        if (!$page->currentrevisionid || !($snapshot = self::get_snapshot((int) $page->currentrevisionid))) {
            return [];
        }
        return $snapshot['blocks'] ?? [];
    }

    /**
     * Keys of the list items of a block (they name its item images).
     *
     * @param array $block Block in the client shape.
     * @return string[]
     */
    private static function item_keys(array $block): array {
        $keys = [];
        foreach ($block['content'] ?? [] as $value) {
            if (is_array($value) && array_is_list($value)) {
                foreach ($value as $item) {
                    if (is_array($item) && isset($item['key'])) {
                        $keys[] = (string) $item['key'];
                    }
                }
            }
        }
        return $keys;
    }

    /**
     * Moodle block instance ids used by blocks.
     *
     * @param array $blocks Blocks in the client shape.
     * @return int[]
     */
    private static function instance_ids(array $blocks): array {
        $ids = [];
        foreach ($blocks as $block) {
            if (moodle_blocks::blockname((string) ($block['type'] ?? '')) && !empty($block['content']['instanceid'])) {
                $ids[] = (int) $block['content']['instanceid'];
            }
        }
        return $ids;
    }

    /**
     * Save the builder state.
     *
     * @param array $pagedata Page fields, with id 0 for a new page.
     * @param array $rawblocks Blocks in the client shape, in display order.
     * @param string $action draft, publish, unpublish or archive.
     * @param string $note Optional revision note.
     * @return array page, blocks, idmap (client id => block id), haschanges
     */
    public static function save(array $pagedata, array $rawblocks, string $action = 'draft', string $note = ''): array {
        global $DB, $USER;
        if (!in_array($action, ['draft', 'publish', 'unpublish', 'archive'], true)) {
            throw new \invalid_parameter_exception('Unknown action: ' . $action);
        }
        $pageid = (int) ($pagedata['id'] ?? 0);
        $existing = $pageid ? self::get_page($pageid) : null;
        $fields = self::normalise_page($pagedata, $pageid);
        $blocks = array_map([block_data::class, 'normalise'], array_values($rawblocks));
        $now = time();

        $transaction = $DB->start_delegated_transaction();
        self::release_slug($fields['slug']);
        $record = (object) array_diff_key($fields, ['access' => 1]);
        $record->noindex = $fields['noindex'] ? 1 : 0;
        $record->timemodified = $now;
        $record->modifiedby = $USER->id;
        if ($existing) {
            $record->id = $pageid;
            $DB->update_record('local_retani_page', $record);
        } else {
            $record->status = 'draft';
            $record->authorid = $USER->id;
            $record->timecreated = $now;
            $pageid = $DB->insert_record('local_retani_page', $record);
        }
        self::set_access($pageid, $fields['access']);

        // Upsert blocks; sortorder is the position on the page, so the order survives layout changes.
        $current = $DB->get_records_menu('local_retani_block', ['pageid' => $pageid], '', 'id, id AS bid');
        $idmap = [];
        $kept = [];
        foreach ($blocks as $i => $block) {
            if ($blockname = moodle_blocks::blockname($block['type'])) {
                // Real Moodle block: make sure its block instance exists and belongs to this page.
                $block['content']['instanceid'] = moodle_blocks::ensure_instance(
                    $blockname,
                    (int) ($block['content']['instanceid'] ?? 0),
                    $pageid
                );
                $blocks[$i] = $block;
            }
            $rec = block_data::to_record($block, $pageid, $i);
            $rec->timemodified = $now;
            if ($block['id'] && isset($current[$block['id']])) {
                $rec->id = $block['id'];
                $DB->update_record('local_retani_block', $rec);
            } else {
                $rec->timecreated = $now;
                $rec->id = $DB->insert_record('local_retani_block', $rec);
            }
            if (!empty($block['content']['draftitemid'])) {
                files::save_draft($block['content']['draftitemid'], files::AREA_BLOCK, (int) $rec->id);
            }
            foreach ($block['content'] as $value) {
                if (is_array($value) && array_is_list($value)) {
                    foreach ($value as $item) {
                        if (!empty($item['draftitemid']) && isset($item['key'])) {
                            files::save_item_draft((int) $item['draftitemid'], (int) $rec->id, (string) $item['key']);
                        }
                    }
                }
            }
            $blocks[$i]['id'] = (int) $rec->id;
            $idmap[$block['clientid'] !== '' ? $block['clientid'] : (string) $rec->id] = (int) $rec->id;
            $kept[] = (int) $rec->id;
        }
        $removed = array_diff(array_map('intval', array_keys($current)), $kept);
        if ($removed) {
            $DB->delete_records_list('local_retani_block', 'id', $removed);
        }

        $page = self::get_page($pageid);
        // Built from the stored rows so it matches has_unpublished_changes() exactly.
        $snapshot = self::snapshot(self::export_page($page), self::get_blocks($pageid));
        $oldpublished = $existing ? self::published_block_ids($existing) : [];
        $update = ['id' => $pageid];
        if ($action === 'publish') {
            $update['currentrevisionid'] = self::add_revision(
                $pageid,
                $snapshot,
                $note !== '' ? $note : get_string('revisionpublished', 'local_retanipage_builder')
            );
            $update['status'] = 'published';
            $update['timepublished'] = $now;
        } else {
            self::add_revision($pageid, $snapshot, $note !== '' ? $note : get_string('revisiondraft', 'local_retanipage_builder'));
            if ($action === 'unpublish') {
                $update['status'] = 'draft';
            } else if ($action === 'archive') {
                $update['status'] = 'archived';
            }
        }
        if (count($update) > 1) {
            $DB->update_record('local_retani_page', (object) $update);
        }
        $page = self::get_page($pageid);

        // Remove images no longer used by the working copy or the published revision.
        $stillused = array_merge($kept, self::published_block_ids($page));
        foreach (array_diff(array_merge($removed, $oldpublished), $stillused) as $blockid) {
            files::delete_block((int) $blockid);
        }
        // List item images of items gone from both the working copy and the published revision.
        $itemkeys = [];
        foreach (array_merge(self::get_blocks($pageid), self::published_blocks($page)) as $block) {
            $bid = (int) ($block['id'] ?? 0);
            $itemkeys[$bid] = array_merge($itemkeys[$bid] ?? [], self::item_keys($block));
        }
        foreach ($kept as $blockid) {
            files::prune_items($blockid, $itemkeys[$blockid] ?? []);
        }
        // Same for Moodle block instances.
        moodle_blocks::cleanup($pageid, array_merge(
            self::instance_ids(self::get_blocks($pageid)),
            self::instance_ids(self::published_blocks($page))
        ));
        $transaction->allow_commit();

        $event = $existing ? page_updated::create_from_page($page) : page_created::create_from_page($page);
        $event->trigger();

        return [
            'page' => self::export_page($page),
            'blocks' => self::get_blocks($pageid),
            'idmap' => $idmap,
            'haschanges' => self::has_unpublished_changes($page),
        ];
    }

    /**
     * Duplicate a page as a draft, with its blocks, access rules and images.
     *
     * @param int $id
     * @return \stdClass The new page.
     */
    public static function duplicate(int $id): \stdClass {
        global $DB, $USER;
        $source = self::get_page($id);
        $now = time();
        $transaction = $DB->start_delegated_transaction();
        $copy = clone $source;
        unset($copy->id);
        $copy->title = \core_text::substr(get_string('copyof', 'local_retanipage_builder', $source->title), 0, 255);
        $copy->slug = self::unique_slug(\core_text::substr($source->slug, 0, 190) . '-copy');
        self::release_slug($copy->slug);
        $copy->status = 'draft';
        $copy->sourcepageid = $source->id;
        $copy->authorid = $USER->id;
        $copy->modifiedby = $USER->id;
        $copy->currentrevisionid = null;
        $copy->timepublished = null;
        $copy->views = 0;
        $copy->timecreated = $now;
        $copy->timemodified = $now;
        $copy->id = $DB->insert_record('local_retani_page', $copy);

        foreach ($DB->get_records('local_retani_pageperm', ['pageid' => $source->id]) as $rule) {
            unset($rule->id);
            $rule->pageid = $copy->id;
            $DB->insert_record('local_retani_pageperm', $rule);
        }
        foreach ($DB->get_records('local_retani_block', ['pageid' => $source->id], 'sortorder, id') as $block) {
            $oldid = $block->id;
            unset($block->id);
            $block->pageid = $copy->id;
            if ($blockname = moodle_blocks::blockname((string) $block->blocktype)) {
                // Each page has its own Moodle block instances; copy the instance with its configuration.
                $content = json_decode((string) $block->content, true) ?: [];
                $content['instanceid'] = moodle_blocks::copy_instance(
                    (int) ($content['instanceid'] ?? 0),
                    $blockname,
                    (int) $copy->id
                );
                $block->content = json_encode($content);
            }
            $block->timecreated = $now;
            $block->timemodified = $now;
            $newid = $DB->insert_record('local_retani_block', $block);
            files::copy_block((int) $oldid, (int) $newid);
        }
        $page = self::get_page((int) $copy->id);
        self::add_revision(
            (int) $page->id,
            self::snapshot(self::export_page($page), self::get_blocks((int) $page->id)),
            get_string('revisionduplicated', 'local_retanipage_builder', $source->title)
        );
        $transaction->allow_commit();
        page_created::create_from_page($page)->trigger();
        return $page;
    }

    /**
     * Soft delete a page. Its blocks and images are removed; revisions are kept for audit.
     *
     * @param int $id
     */
    public static function delete(int $id): void {
        global $DB, $USER;
        $page = self::get_page($id);
        $transaction = $DB->start_delegated_transaction();
        foreach ($DB->get_fieldset_select('local_retani_block', 'id', 'pageid = ?', [$id]) as $blockid) {
            files::delete_block((int) $blockid);
        }
        foreach (self::published_block_ids($page) as $blockid) {
            files::delete_block($blockid);
        }
        moodle_blocks::delete_page_instances($id);
        $DB->delete_records('local_retani_block', ['pageid' => $id]);
        $DB->delete_records('local_retani_pageperm', ['pageid' => $id]);
        $DB->update_record('local_retani_page', (object) ['id' => $id, 'deleted' => 1, 'timemodified' => time(),
            'modifiedby' => $USER->id]);
        $transaction->allow_commit();
        page_deleted::create_from_page($page)->trigger();
    }

    /**
     * Count pages per status.
     *
     * @return array all, published, draft, archived
     */
    public static function counts(): array {
        global $DB;
        $counts = array_fill_keys(self::STATUSES, 0);
        $rows = $DB->get_records_sql('SELECT status, COUNT(1) AS n FROM {local_retani_page} WHERE deleted = 0 GROUP BY status');
        foreach ($rows as $row) {
            $counts[$row->status] = (int) $row->n;
        }
        return ['all' => array_sum($counts)] + $counts;
    }

    /**
     * Search pages.
     *
     * @param string $query Matches title or slug.
     * @param string $status all or a status.
     * @param int $page Zero based page number.
     * @param int $perpage 0 for no limit.
     * @return array total, pages (records)
     */
    public static function search(string $query, string $status, int $page = 0, int $perpage = 0): array {
        global $DB;
        $where = ['deleted = 0'];
        $params = [];
        if (in_array($status, self::STATUSES, true)) {
            $where[] = 'status = :status';
            $params['status'] = $status;
        }
        $query = trim($query);
        if ($query !== '') {
            $where[] = '(' . $DB->sql_like('title', ':q1', false) . ' OR ' . $DB->sql_like('slug', ':q2', false) . ')';
            $params['q1'] = $params['q2'] = '%' . $DB->sql_like_escape($query) . '%';
        }
        $sql = implode(' AND ', $where);
        $total = $DB->count_records_select('local_retani_page', $sql, $params);
        $records = $DB->get_records_select(
            'local_retani_page',
            $sql,
            $params,
            'timemodified DESC, id DESC',
            '*',
            $perpage ? $page * $perpage : 0,
            $perpage
        );
        return ['total' => $total, 'pages' => array_values($records)];
    }

    /**
     * Rows for the page list and for exports.
     *
     * @param \stdClass[] $pages
     * @return array
     */
    public static function list_rows(array $pages): array {
        global $DB;
        $authorids = array_unique(array_filter(array_map(fn($p) => (int) $p->authorid, $pages)));
        $authors = $authorids ? $DB->get_records_list(
            'user',
            'id',
            $authorids,
            '',
            'id, ' . implode(', ', \core_user\fields::get_name_fields())
        ) : [];
        $rows = [];
        foreach ($pages as $i => $p) {
            $author = $authors[$p->authorid] ?? null;
            $name = $author ? fullname($author) : get_string('unknownauthor', 'local_retanipage_builder');
            $initials = '';
            foreach (preg_split('/\s+/', trim($name)) as $word) {
                $initials .= \core_text::strtoupper(\core_text::substr($word, 0, 1));
            }
            $access = self::get_access((int) $p->id);
            $hook = new \local_retanipage_builder\hook\extend_page_actions($p);
            \core\di::get(\core\hook\manager::class)->dispatch($hook);
            $rows[] = [
                'extraactions' => $hook->get_actions(),
                'hasextraactions' => !empty($hook->get_actions()),
                'id' => (int) $p->id,
                'title' => format_string($p->title, true, ['context' => context_system::instance()]),
                'rawtitle' => $p->title,
                'slug' => $p->slug,
                'status' => $p->status,
                'statuslabel' => get_string('status_' . $p->status, 'local_retanipage_builder'),
                'ispublished' => $p->status === 'published',
                'isarchived' => $p->status === 'archived',
                'visibleto' => self::access_label($access),
                'accessmode' => $access['mode'],
                'author' => $name,
                'initials' => \core_text::substr($initials, 0, 2),
                'modified' => userdate($p->timemodified, get_string('strftimedatetimeshort', 'langconfig')),
                'modifiedago' => format_time(time() - $p->timemodified),
                'timemodified' => (int) $p->timemodified,
                'views' => (int) $p->views,
                'art' => art::data_uri(art::KINDS[($p->id * 7) % 4], art::COLORS[$p->id % 3], $p->id),
                'editurl' => (new \core\url('/local/retanipage_builder/edit.php', ['id' => $p->id]))->out(false),
                'viewurl' => self::view_url($p)->out(false),
            ];
        }
        return $rows;
    }

    /**
     * Path in front of a page's slug, after wwwroot.
     *
     * With the short URLs setting on, /pages/ (the web server rewrites it, see public/.htaccess). Otherwise the
     * plugin's route, /local_retanipage_builder/pages/ (route\controller\page_controller), with /r.php in front unless
     * the web server routes unknown paths to r.php.
     *
     * @return string
     */
    public static function path_prefix(): string {
        global $CFG;
        if (get_config('local_retanipage_builder', 'shorturls')) {
            return '/pages/';
        }
        $prefix = '/local_retanipage_builder' . str_replace('{slug}', '', page_controller::PATH);
        return empty($CFG->routerconfigured) ? '/r.php' . $prefix : $prefix;
    }

    /**
     * Public URL of a page.
     *
     * @param \stdClass $page
     * @return \core\url
     */
    public static function view_url(\stdClass $page): \core\url {
        return new \core\url(self::path_prefix() . rawurlencode((string) $page->slug));
    }

    /**
     * Import pages. Rows hold title, slug, status, visibleto, and optional page fields and blocks (JSON exports).
     *
     * @param array $items
     * @param string $mode skip (ignore rows whose slug exists) or keep (add a numbered slug).
     * @param bool $dryrun Only report what would happen.
     * @return array add, duplicates, invalid, created (ids)
     */
    public static function import(array $items, string $mode, bool $dryrun): array {
        global $DB;
        $items = array_slice(array_values($items), 0, self::IMPORT_LIMIT);
        $plan = [];
        $invalid = 0;
        $duplicates = 0;
        $taken = [];
        foreach ($items as $item) {
            $item = is_array($item) ? $item : [];
            $title = \core_text::substr(trim(clean_param((string) ($item['title'] ?? ''), PARAM_TEXT)), 0, 255);
            if ($title === '') {
                $invalid++;
                continue;
            }
            $slug = self::slugify((string) ($item['slug'] ?? '')) ?: self::slugify($title) ?: 'page';
            if (self::slug_taken($slug) || isset($taken[$slug])) {
                $duplicates++;
                if ($mode !== 'keep') {
                    continue;
                }
                $base = $slug;
                $n = 2;
                while (self::slug_taken($slug) || isset($taken[$slug])) {
                    $slug = $base . '-' . $n++;
                }
            }
            $taken[$slug] = true;
            $status = (string) ($item['status'] ?? 'draft');
            $visible = \core_text::strtolower((string) ($item['visibleto'] ?? ''));
            $access = is_array($item['access'] ?? null) ? $item['access'] : ['mode' =>
                (str_starts_with($visible, 'every') || $visible === 'public' || $visible === '') ? 'everyone' : 'loggedin'];
            $plan[] = [
                'page' => array_merge(is_array($item['page'] ?? null) ? $item['page'] : [], [
                    'id' => 0, 'title' => $title, 'slug' => $slug, 'access' => $access,
                ]),
                'blocks' => is_array($item['blocks'] ?? null) ? $item['blocks'] : [],
                'publish' => str_starts_with(\core_text::strtolower($status), 'pub'),
            ];
        }
        $created = [];
        if (!$dryrun) {
            $note = get_string('revisionimported', 'local_retanipage_builder');
            foreach ($plan as $entry) {
                $blocks = [];
                foreach ($entry['blocks'] as $block) {
                    if (is_array($block) && block_types::exists((string) ($block['type'] ?? ''))) {
                        $block['id'] = 0;
                        // Draft files and Moodle block instances belong to the site that exported the page.
                        unset($block['content']['instanceid']);
                        $block['content'] = block_data::strip_transient($block['content']);
                        $blocks[] = $block;
                    }
                }
                $result = self::save($entry['page'], $blocks, $entry['publish'] ? 'publish' : 'draft', $note);
                $created[] = $result['page']['id'];
            }
        }
        return ['add' => count($plan), 'duplicates' => $duplicates, 'invalid' => $invalid, 'created' => $created];
    }

    /**
     * Full export data for JSON files (re-importable).
     *
     * @param \stdClass[] $pages
     * @return array
     */
    public static function export_full(array $pages): array {
        $rows = self::list_rows($pages);
        $out = [];
        foreach ($pages as $i => $page) {
            $data = self::export_page($page);
            $blocks = self::get_blocks((int) $page->id);
            $out[] = [
                'title' => $page->title,
                'slug' => $page->slug,
                'status' => $page->status,
                'visibleto' => $rows[$i]['visibleto'],
                'author' => $rows[$i]['author'],
                'modified' => userdate($page->timemodified, '%Y-%m-%dT%H:%M:%S'),
                'page' => array_diff_key($data, ['id' => 1, 'title' => 1, 'slug' => 1, 'status' => 1, 'access' => 1]),
                'access' => $data['access'],
                'blocks' => array_map(function ($b) {
                    unset($b['id']);
                    return $b;
                }, $blocks),
            ];
        }
        return $out;
    }
}
