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

/**
 * Library callbacks.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

use local_retanipage_builder\local\files;
use local_retanipage_builder\local\page_manager;

/**
 * Serve block and mega menu images.
 *
 * Block images follow the visibility of their page. Mega menu images are public, like the menu itself.
 *
 * @param stdClass $course
 * @param stdClass|null $cm
 * @param context $context
 * @param string $filearea
 * @param array $args
 * @param bool $forcedownload
 * @param array $options
 * @return bool false when the file is not found
 */
function local_retanipage_builder_pluginfile($course, $cm, $context, $filearea, $args, $forcedownload, array $options = []) {
    global $DB;
    if (
        $context->contextlevel != CONTEXT_SYSTEM ||
            !in_array($filearea, [files::AREA_BLOCK, files::AREA_ITEM, files::AREA_MEGA], true)
    ) {
        return false;
    }
    $itemid = (int) array_shift($args);
    if ($filearea === files::AREA_BLOCK || $filearea === files::AREA_ITEM) {
        // The block may only exist in the published revision, so look the page up through both.
        $pageid = $DB->get_field('local_retani_block', 'pageid', ['id' => $itemid]);
        $page = $pageid ? $DB->get_record('local_retani_page', ['id' => $pageid]) : null;
        if (!$page) {
            foreach ($DB->get_records('local_retani_page', ['deleted' => 0, 'status' => 'published'], '', '*') as $candidate) {
                $snapshot = $candidate->currentrevisionid ? page_manager::get_snapshot((int) $candidate->currentrevisionid) : null;
                if ($snapshot && in_array($itemid, array_map(fn($b) => (int) ($b['id'] ?? 0), $snapshot['blocks'] ?? []), true)) {
                    $page = $candidate;
                    break;
                }
            }
        }
        if (!$page || !page_manager::can_view($page)) {
            return false;
        }
    }
    $filename = array_pop($args);
    $filepath = $args ? '/' . implode('/', $args) . '/' : '/';
    $file = get_file_storage()->get_file($context->id, files::COMPONENT, $filearea, $itemid, $filepath, $filename);
    if (!$file || $file->is_directory()) {
        return false;
    }
    send_stored_file($file, DAYSECS, 0, $forcedownload, $options);
}
