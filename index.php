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
 * Page list and site navigation.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

require('../../config.php');
require_once($CFG->libdir . '/adminlib.php');

use local_retanipage_builder\local\feature;
use local_retanipage_builder\local\page_manager;

admin_externalpage_setup('local_retanipage_builder_pages');

$context = context_system::instance();
$canpages = has_capability('local/retanipage_builder:managepages', $context);
$cannav = has_capability('local/retanipage_builder:managenavigation', $context);
$tab = optional_param('tab', $canpages ? 'pages' : 'navigation', PARAM_ALPHA);
if (($tab === 'pages' && !$canpages) || ($tab === 'navigation' && !$cannav) || !in_array($tab, ['pages', 'navigation'])) {
    $tab = $canpages ? 'pages' : 'navigation';
}

$PAGE->set_url(new moodle_url('/local/retanipage_builder/index.php', ['tab' => $tab]));
$PAGE->set_title(get_string('pages', 'local_retanipage_builder'));
$PAGE->set_heading(get_string('pages', 'local_retanipage_builder'));
$PAGE->add_body_class('rpb-admin');

$counts = $canpages ? page_manager::counts() : ['all' => 0];
$tabs = [];
if ($canpages) {
    $tabs[] = ['key' => 'pages', 'label' => get_string('tabpages', 'local_retanipage_builder'), 'count' => $counts['all'],
        'url' => (new moodle_url('/local/retanipage_builder/index.php', ['tab' => 'pages']))->out(false),
        'selected' => $tab === 'pages'];
}
if ($cannav) {
    $navcount = $DB->count_records_sql('SELECT COUNT(1) FROM {local_retani_navitem} n JOIN {local_retani_menu} m
        ON m.id = n.menuid WHERE m.handle = ?', ['main']);
    $tabs[] = ['key' => 'navigation', 'label' => get_string('tabnavigation', 'local_retanipage_builder'), 'count' => $navcount,
        'url' => (new moodle_url('/local/retanipage_builder/index.php', ['tab' => 'navigation']))->out(false),
        'selected' => $tab === 'navigation'];
}

$data = [
    'tabs' => $tabs,
    'ispages' => $tab === 'pages',
    'isnavigation' => $tab === 'navigation',
    'canpages' => $canpages,
    'importexport' => feature::enabled('importexport'),
    'newurl' => (new moodle_url('/local/retanipage_builder/edit.php'))->out(false),
    'exporturl' => (new moodle_url('/local/retanipage_builder/export.php'))->out(false),
    'sesskey' => sesskey(),
    'filters' => [
        ['value' => 'all', 'label' => get_string('filterall', 'local_retanipage_builder')],
        ['value' => 'published', 'label' => get_string('status_published', 'local_retanipage_builder')],
        ['value' => 'draft', 'label' => get_string('status_draft', 'local_retanipage_builder')],
        ['value' => 'archived', 'label' => get_string('status_archived', 'local_retanipage_builder')],
    ],
];

if ($tab === 'pages') {
    $PAGE->requires->js_call_amd('local_retanipage_builder/pagelist', 'init', ['[data-region="rpb-pagelist"]']);
} else {
    $PAGE->requires->js_call_amd('local_retanipage_builder/navigation', 'init', ['[data-region="rpb-navigation"]',
        ['megamenu' => feature::enabled('megamenu'), 'multimenu' => feature::enabled('multimenu')]]);
}

echo $OUTPUT->header();
echo $OUTPUT->render_from_template('local_retanipage_builder/pagelist', $data);
echo $OUTPUT->footer();
