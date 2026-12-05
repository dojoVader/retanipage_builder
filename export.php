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
 * Export pages (current filter) as JSON or CSV, or download the CSV import template.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

require('../../config.php');
require_once($CFG->libdir . '/csvlib.class.php');

use local_retanipage_builder\local\page_manager;

$format = required_param('format', PARAM_ALPHA);
$query = optional_param('q', '', PARAM_TEXT);
$status = optional_param('status', 'all', PARAM_ALPHA);

require_login();
require_sesskey();
require_capability('local/retanipage_builder:managepages', context_system::instance());
\local_retanipage_builder\local\feature::require('importexport');

$filename = 'retani-pages-' . userdate(time(), '%Y-%m-%d', 99, false);
$headers = ['title', 'slug', 'status', 'visibleto', 'author', 'modified'];

if ($format === 'template') {
    $csv = new csv_export_writer();
    $csv->set_filename('retani-pages-template');
    $csv->add_data(['title', 'slug', 'status', 'visibleto']);
    $csv->add_data(['About our programmes', 'about-programmes', 'draft', 'Everyone']);
    $csv->add_data(['Orientation, week one', 'orientation-week-one', 'published', 'Logged in']);
    $csv->download_file();
    die();
}

$pages = page_manager::search($query, $status)['pages'];

if ($format === 'json') {
    $data = [
        'exportedat' => date('c'),
        'source' => 'Retani page builder',
        'version' => 1,
        'pages' => page_manager::export_full($pages),
    ];
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    send_file($json, $filename . '.json', 0, 0, true, true, 'application/json');
} else if ($format === 'csv') {
    $csv = new csv_export_writer();
    $csv->set_filename($filename);
    $csv->add_data($headers);
    foreach (page_manager::list_rows($pages) as $row) {
        $csv->add_data([$row['rawtitle'], $row['slug'], $row['status'], $row['visibleto'], $row['author'],
            userdate($row['timemodified'], '%Y-%m-%d %H:%M')]);
    }
    $csv->download_file();
} else {
    throw new invalid_parameter_exception('Unknown format');
}
