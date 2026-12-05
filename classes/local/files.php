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
use core\url as moodle_url;

/**
 * File API helpers for block images and mega menu images.
 *
 * Uploads go to the user's draft area first (see upload.php), then are moved into the permanent
 * area with file_save_draft_area_files() when the page or menu is saved.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class files {
    /** @var string Component. */
    public const COMPONENT = 'local_retanipage_builder';

    /** @var string File area for hero and image blocks, itemid = block id. */
    public const AREA_BLOCK = 'blockimage';

    /** @var string File area for mega menu panels, itemid = navitem id. */
    public const AREA_MEGA = 'megaimage';

    /** @var string File area for list item images (gallery, slides, people...), itemid = block id, path = /item key/. */
    public const AREA_ITEM = 'itemimage';

    /**
     * Options for the image areas.
     *
     * @return array
     */
    public static function options(): array {
        global $CFG;
        return [
            'subdirs' => 0,
            'maxfiles' => 1,
            'maxbytes' => get_max_upload_file_size($CFG->maxbytes),
            'accepted_types' => ['web_image'],
        ];
    }

    /**
     * Move a draft upload into a permanent area, replacing what was there.
     *
     * @param int $draftitemid
     * @param string $area
     * @param int $itemid
     */
    public static function save_draft(int $draftitemid, string $area, int $itemid): void {
        global $CFG;
        require_once($CFG->libdir . '/filelib.php');
        if ($draftitemid <= 0) {
            return;
        }
        file_save_draft_area_files(
            $draftitemid,
            context_system::instance()->id,
            self::COMPONENT,
            $area,
            $itemid,
            self::options()
        );
    }

    /**
     * Get the stored image of an item.
     *
     * @param string $area
     * @param int $itemid
     * @return \stored_file|null
     */
    public static function get_file(string $area, int $itemid): ?\stored_file {
        if ($itemid <= 0) {
            return null;
        }
        $fs = get_file_storage();
        $files = $fs->get_area_files(context_system::instance()->id, self::COMPONENT, $area, $itemid, 'sortorder, id', false);
        return $files ? reset($files) : null;
    }

    /**
     * Public URL of the stored image of an item.
     *
     * @param string $area
     * @param int $itemid
     * @return string '' when there is no file.
     */
    public static function url(string $area, int $itemid): string {
        $file = self::get_file($area, $itemid);
        if (!$file) {
            return '';
        }
        return moodle_url::make_pluginfile_url(
            $file->get_contextid(),
            self::COMPONENT,
            $area,
            $itemid,
            $file->get_filepath(),
            $file->get_filename()
        )->out(false);
    }

    /**
     * URL of a file waiting in the current user's draft area.
     *
     * @param int $draftitemid
     * @return string '' when the draft area is empty.
     */
    public static function draft_url(int $draftitemid): string {
        global $USER;
        if ($draftitemid <= 0) {
            return '';
        }
        $fs = get_file_storage();
        $usercontext = \core\context\user::instance($USER->id);
        $files = $fs->get_area_files($usercontext->id, 'user', 'draft', $draftitemid, 'id DESC', false);
        if (!$files) {
            return '';
        }
        $file = reset($files);
        return moodle_url::make_draftfile_url($draftitemid, $file->get_filepath(), $file->get_filename())->out(false);
    }

    /**
     * Copy the image of one item to another (used by Duplicate).
     *
     * @param string $area
     * @param int $fromitemid
     * @param int $toitemid
     */
    public static function copy(string $area, int $fromitemid, int $toitemid): void {
        $file = self::get_file($area, $fromitemid);
        if ($file) {
            get_file_storage()->create_file_from_storedfile(['itemid' => $toitemid], $file);
        }
    }

    /**
     * Move a draft upload into the image of one list item, replacing what was there.
     *
     * @param int $draftitemid
     * @param int $blockid
     * @param string $itemkey
     */
    public static function save_item_draft(int $draftitemid, int $blockid, string $itemkey): void {
        global $USER;
        if ($draftitemid <= 0 || $blockid <= 0 || !preg_match('/^[a-z0-9]{4,16}$/', $itemkey)) {
            return;
        }
        $fs = get_file_storage();
        $usercontext = \core\context\user::instance($USER->id);
        $drafts = $fs->get_area_files($usercontext->id, 'user', 'draft', $draftitemid, 'id DESC', false);
        if (!$drafts) {
            return;
        }
        $draft = reset($drafts);
        $contextid = context_system::instance()->id;
        $path = '/' . $itemkey . '/';
        foreach ($fs->get_directory_files($contextid, self::COMPONENT, self::AREA_ITEM, $blockid, $path, false, false) as $old) {
            $old->delete();
        }
        $fs->create_file_from_storedfile(['contextid' => $contextid, 'component' => self::COMPONENT,
            'filearea' => self::AREA_ITEM, 'itemid' => $blockid, 'filepath' => $path, 'userid' => $USER->id], $draft);
    }

    /**
     * Public URL of a list item's image.
     *
     * @param int $blockid
     * @param string $itemkey
     * @return string '' when there is none.
     */
    public static function item_url(int $blockid, string $itemkey): string {
        if ($blockid <= 0 || $itemkey === '') {
            return '';
        }
        $files = get_file_storage()->get_directory_files(
            context_system::instance()->id,
            self::COMPONENT,
            self::AREA_ITEM,
            $blockid,
            '/' . $itemkey . '/',
            false,
            false
        );
        if (!$files) {
            return '';
        }
        $file = reset($files);
        return moodle_url::make_pluginfile_url(
            $file->get_contextid(),
            self::COMPONENT,
            self::AREA_ITEM,
            $blockid,
            $file->get_filepath(),
            $file->get_filename()
        )->out(false);
    }

    /**
     * Delete list item images whose item is gone.
     *
     * @param int $blockid
     * @param string[] $keep Item keys still in use.
     */
    public static function prune_items(int $blockid, array $keep): void {
        $files = get_file_storage()->get_area_files(
            context_system::instance()->id,
            self::COMPONENT,
            self::AREA_ITEM,
            $blockid,
            'id',
            false
        );
        foreach ($files as $file) {
            if (!in_array(trim($file->get_filepath(), '/'), $keep, true)) {
                $file->delete();
            }
        }
    }

    /**
     * Copy all images of a block (its own image and its list item images) to another block.
     *
     * @param int $fromblockid
     * @param int $toblockid
     */
    public static function copy_block(int $fromblockid, int $toblockid): void {
        self::copy(self::AREA_BLOCK, $fromblockid, $toblockid);
        $fs = get_file_storage();
        foreach (
            $fs->get_area_files(
                context_system::instance()->id,
                self::COMPONENT,
                self::AREA_ITEM,
                $fromblockid,
                'id',
                false
            ) as $file
        ) {
            $fs->create_file_from_storedfile(['itemid' => $toblockid], $file);
        }
    }

    /**
     * Delete all images of a block.
     *
     * @param int $blockid
     */
    public static function delete_block(int $blockid): void {
        self::delete(self::AREA_BLOCK, $blockid);
        self::delete(self::AREA_ITEM, $blockid);
    }

    /**
     * Delete the image of an item.
     *
     * @param string $area
     * @param int $itemid
     */
    public static function delete(string $area, int $itemid): void {
        get_file_storage()->delete_area_files(context_system::instance()->id, self::COMPONENT, $area, $itemid);
    }
}
