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
 * Shows a builder page to learners. Accepts ?slug=, ?id= or a slash argument (view.php/my-page).
 *
 * Pages are linked at /local_retanipage_builder/pages/{slug} (route\controller\page_controller); this script keeps
 * older links working.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

// Pages can be public, so login is not forced here: page_view::output() calls require_login() when the page needs it.
// phpcs:ignore moodle.Files.RequireLogin.Missing
require('../../config.php');

use local_retanipage_builder\local\page_manager;
use local_retanipage_builder\local\page_view;

$slug = optional_param('slug', '', PARAM_ALPHANUMEXT);
$id = optional_param('id', 0, PARAM_INT);
$preview = optional_param('preview', 0, PARAM_BOOL);
if ($slug === '' && !$id && ($arg = get_file_argument())) {
    $slug = clean_param(trim($arg, '/'), PARAM_ALPHANUMEXT);
}

$page = $id ? $DB->get_record('local_retani_page', ['id' => $id, 'deleted' => 0]) : page_manager::get_by_slug($slug);
echo page_view::render($page ?: null, $slug, (bool) $preview);
