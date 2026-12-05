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
 * Post installation steps.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/**
 * Creates the default site menu.
 *
 * @return bool
 */
function xmldb_local_retanipage_builder_install() {
    global $DB;
    if (!$DB->record_exists('local_retani_menu', ['handle' => 'main'])) {
        $now = time();
        $DB->insert_record('local_retani_menu', (object) [
            'name' => get_string('defaultmenuname', 'local_retanipage_builder'),
            'handle' => 'main',
            'location' => 'header',
            'enabled' => 1,
            'maxdepth' => 3,
            'timecreated' => $now,
            'timemodified' => $now,
        ]);
    }
    return true;
}
