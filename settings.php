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
 * Admin tree entries.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die();

if (
    $hassiteconfig || has_any_capability(['local/retanipage_builder:managepages',
        'local/retanipage_builder:managenavigation'], context_system::instance())
) {
    $ADMIN->add('appearance', new admin_externalpage(
        'local_retanipage_builder_pages',
        get_string('pages', 'local_retanipage_builder'),
        new moodle_url('/local/retanipage_builder/index.php'),
        ['local/retanipage_builder:managepages', 'local/retanipage_builder:managenavigation']
    ));
}

if ($hassiteconfig) {
    $settings = new admin_settingpage('local_retanipage_builder', get_string('pluginname', 'local_retanipage_builder'));
    $settings->add(new admin_setting_configcheckbox(
        'local_retanipage_builder/shorturls',
        get_string('shorturls', 'local_retanipage_builder'),
        get_string('shorturls_desc', 'local_retanipage_builder'),
        0
    ));
    $ADMIN->add('localplugins', $settings);
}
