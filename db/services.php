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
 * External functions used by the page builder screens.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die();

$functions = [];
foreach (
    [
    'get_pages' => ['read', 'List pages with search, status filter and paging'],
    'duplicate_page' => ['write', 'Duplicate a page as a draft'],
    'delete_page' => ['write', 'Delete a page'],
    'import_pages' => ['write', 'Import pages from parsed JSON or CSV rows'],
    'save_page' => ['write', 'Save a page and its blocks as a draft, or publish it'],
    'render_blocks' => ['read', 'Render blocks for the builder canvas'],
    'get_revisions' => ['read', 'List the saved revisions of a page'],
    'get_revision' => ['read', 'Get the snapshot of one revision'],
    'get_menu' => ['read', 'Get a menu tree with its mega menu settings'],
    'save_menu' => ['write', 'Save a menu tree with its mega menu settings'],
    ] as $name => [$type, $description]
) {
    $functions['local_retanipage_builder_' . $name] = [
        'classname' => 'local_retanipage_builder\\external\\' . $name,
        'description' => $description,
        'type' => $type,
        'ajax' => true,
        'loginrequired' => true,
    ];
}
