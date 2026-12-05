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
 * Receives one image upload into the current user's draft file area.
 *
 * The builder then sends the draft item id with the block or mega menu, and the save moves the file into the
 * permanent area with file_save_draft_area_files().
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

define('AJAX_SCRIPT', true);

require('../../config.php');
require_once($CFG->libdir . '/filelib.php');

use local_retanipage_builder\local\files;

require_login();
require_sesskey();
$context = context_system::instance();
if (!has_any_capability(['local/retanipage_builder:managepages', 'local/retanipage_builder:managenavigation'], $context)) {
    throw new required_capability_exception($context, 'local/retanipage_builder:managepages', 'nopermissions', '');
}

$draftitemid = optional_param('draftitemid', 0, PARAM_INT);
$upload = $_FILES['file'] ?? null;
if (!$upload || !isset($upload['error']) || is_array($upload['error'])) {
    throw new moodle_exception('uploadnofilefound');
}
if ($upload['error'] !== UPLOAD_ERR_OK) {
    throw new moodle_exception('uploadproblem');
}
$maxbytes = files::options()['maxbytes'];
if ($maxbytes > 0 && $upload['size'] > $maxbytes) {
    throw new file_exception('maxbytes');
}

// Raster images only: SVG is excluded because it can carry scripts.
$filename = clean_param($upload['name'], PARAM_FILE);
$allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif'];
$info = @getimagesize($upload['tmp_name']);
if (
    $filename === '' || !$info || !in_array($info['mime'], $allowed, true) ||
        !in_array(mimeinfo('type', $filename), $allowed, true)
) {
    throw new moodle_exception('errorimageonly', 'local_retanipage_builder');
}

$usercontext = context_user::instance($USER->id);
$fs = get_file_storage();
if ($draftitemid <= 0) {
    $draftitemid = file_get_unused_draft_itemid();
}
$fs->delete_area_files($usercontext->id, 'user', 'draft', $draftitemid);
$fs->create_file_from_pathname([
    'contextid' => $usercontext->id,
    'component' => 'user',
    'filearea' => 'draft',
    'itemid' => $draftitemid,
    'filepath' => '/',
    'filename' => $filename,
    'userid' => $USER->id,
], $upload['tmp_name']);

echo json_encode([
    'draftitemid' => $draftitemid,
    'filename' => $filename,
    'url' => files::draft_url($draftitemid),
]);
