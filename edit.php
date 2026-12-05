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
 * Page builder.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

require('../../config.php');
require_once($CFG->dirroot . '/cohort/lib.php');

use local_retanipage_builder\local\block_types;
use local_retanipage_builder\local\feature;
use local_retanipage_builder\local\files;
use local_retanipage_builder\local\page_manager;

$id = optional_param('id', 0, PARAM_INT);

require_login();
$context = context_system::instance();
require_capability('local/retanipage_builder:managepages', $context);

$PAGE->set_context($context);
$PAGE->set_url(new moodle_url('/local/retanipage_builder/edit.php', $id ? ['id' => $id] : []));
$PAGE->set_pagelayout('embedded');
$PAGE->add_body_class('rpb-builder-body');

if ($id) {
    $page = page_manager::get_page($id);
    $pagedata = page_manager::export_page($page);
    $blocks = page_manager::get_blocks($id);
    $haschanges = page_manager::has_unpublished_changes($page);
    $viewurl = page_manager::view_url($page)->out(false);
} else {
    $pagedata = [
        'id' => 0, 'title' => get_string('untitledpage', 'local_retanipage_builder'), 'slug' => '', 'status' => 'draft',
        'summary' => '', 'layout' => 'standard', 'seotitle' => '', 'seodescription' => '', 'noindex' => false,
        'customcss' => '', 'access' => ['mode' => 'everyone', 'roles' => [], 'cohorts' => [], 'guest' => false],
    ];
    $blocks = [];
    $haschanges = false;
    $viewurl = '';
}
$PAGE->set_title(get_string('editingpage', 'local_retanipage_builder', format_string($pagedata['title'])));

$roles = [];
foreach (role_fix_names(get_all_roles(), $context, ROLENAME_ORIGINAL) as $role) {
    $roles[] = ['value' => (string) $role->id, 'label' => $role->localname];
}
$cohorts = [];
foreach (cohort_get_all_cohorts(0, 500)['cohorts'] as $cohort) {
    $cohorts[] = ['value' => (string) $cohort->id, 'label' => format_string($cohort->name)];
}

$strings = [];
foreach (
    ['unsaved', 'draftsaved', 'notsaved', 'published', 'publishedchanges', 'archived', 'saving', 'savedraft',
        'publish', 'preview', 'exitpreview', 'blocksaved', 'publishedto', 'unpublished', 'archivedmsg', 'leavewarning',
        'nolayers', 'noblocksmatch', 'dropstart', 'dropend', 'pagesettings', 'restorerevision', 'restored', 'live',
        'norevisions', 'uploading', 'uploadfailed', 'chooseimage', 'replaceimage', 'removeimage', 'imagemissing',
        'usetemplate', 'unpublish', 'archive', 'moveearlier', 'movelater', 'duplicate', 'delete', 'deleteblock',
        'close', 'blockdeleted', 'regionmain', 'regionleft', 'regionright', 'loading', 'saveerror', 'hiddenblock',
        'revisionby', 'history', 'blocks', 'layers', 'searchblocks', 'contentgroup', 'moodlegroup', 'palettehelp',
        'desktop', 'tablet', 'mobile', 'undo', 'redo', 'statusgroup', 'statushelp', 'allpages', 'viewpage', 'auto',
        'canvas', 'builderlabel', 'lockedblock', 'lockedblockhelp', 'additem', 'removeitem', 'itemn', 'choosetemplate',
        'templates', 'useblank', 'confirmtemplate'] as $key
) {
    $strings[$key] = get_string('js_' . $key, 'local_retanipage_builder');
}
// Site navigation shown in the canvas frame.
$strings['home'] = get_string('home');
$strings['dashboard'] = get_string('myhome');
$strings['mycourses'] = get_string('mycourses');

$accessopts = [
    ['value' => 'everyone', 'label' => get_string('access_everyone', 'local_retanipage_builder')],
    ['value' => 'loggedin', 'label' => get_string('access_loggedin', 'local_retanipage_builder')],
];
// Audience rules are an optional feature; a page that already has them keeps showing them so they can be removed.
$audience = feature::enabled('audience') || $pagedata['access']['mode'] === 'restricted';
if ($audience) {
    $accessopts[] = ['value' => 'restricted', 'label' => get_string('access_restricted', 'local_retanipage_builder')];
}

$pagefields = [
    ['name' => get_string('grouppage', 'local_retanipage_builder'), 'fields' => [
        ['key' => 'page.title', 'kind' => 'text', 'label' => get_string('pagetitle', 'local_retanipage_builder')],
        ['key' => 'page.slug', 'kind' => 'text', 'label' => get_string('urlslug', 'local_retanipage_builder'),
            'hint' => get_string('urlslughint', 'local_retanipage_builder')],
        ['key' => 'page.summary', 'kind' => 'area', 'rows' => 3, 'label' => get_string('summary', 'local_retanipage_builder')],
        ['key' => 'page.layout', 'kind' => 'seg', 'label' => get_string('pagelayout', 'local_retanipage_builder'), 'opts' => [
            ['value' => 'standard', 'label' => get_string('layoutstandard', 'local_retanipage_builder')],
            ['value' => 'fullwidth', 'label' => get_string('layoutfullwidth', 'local_retanipage_builder')],
            ['value' => 'sidebars', 'label' => get_string('layoutsidebars', 'local_retanipage_builder')],
        ]],
    ]],
    ['name' => get_string('groupaccess', 'local_retanipage_builder'), 'fields' => [
        ['key' => 'access.mode', 'kind' => 'seg', 'label' => get_string('visibleto', 'local_retanipage_builder'),
            'opts' => $accessopts],
        ['key' => 'access.roles', 'kind' => 'checklist', 'label' => get_string('accessroles', 'local_retanipage_builder'),
            'opts' => $roles, 'showif' => ['access.mode' => 'restricted']],
        ['key' => 'access.cohorts', 'kind' => 'checklist', 'label' => get_string('accesscohorts', 'local_retanipage_builder'),
            'opts' => $cohorts, 'showif' => ['access.mode' => 'restricted'],
            'empty' => get_string('nocohorts', 'local_retanipage_builder')],
        ['key' => 'access.guest', 'kind' => 'toggle', 'label' => get_string('accessguest', 'local_retanipage_builder'),
            'showif' => ['access.mode' => 'restricted']],
    ]],
    ['name' => get_string('groupseo', 'local_retanipage_builder'), 'fields' => [
        ['key' => 'page.seotitle', 'kind' => 'text', 'label' => get_string('seotitle', 'local_retanipage_builder'),
            'hint' => get_string('seotitlehint', 'local_retanipage_builder')],
        ['key' => 'page.seodescription', 'kind' => 'area', 'rows' => 3, 'maxlength' => 320,
            'label' => get_string('seodescription', 'local_retanipage_builder')],
        ['key' => 'page.noindex', 'kind' => 'toggle', 'label' => get_string('noindex', 'local_retanipage_builder')],
    ]],
];
if (feature::enabled('customcss')) {
    $pagefields[] = ['name' => get_string('grouppagecss', 'local_retanipage_builder'), 'fields' => [
        ['key' => 'page.customcss', 'kind' => 'area', 'rows' => 8, 'mono' => true,
            'label' => get_string('pagecustomcss', 'local_retanipage_builder'),
            'hint' => get_string('pagecsshint', 'local_retanipage_builder')],
    ]];
}

$config = [
    'page' => $pagedata,
    'blocks' => $blocks,
    'starter' => block_types::starter_template(),
    'templates' => block_types::templates(),
    'types' => block_types::export_for_js(),
    'palettegroups' => block_types::groups_for_js(),
    'features' => feature::export_for_js(),
    'pagefields' => $pagefields,
    'haschanges' => $haschanges,
    'strings' => $strings,
    'urls' => [
        'pages' => (new moodle_url('/local/retanipage_builder/index.php'))->out(false),
        'view' => $viewurl,
        'pathprefix' => page_manager::path_prefix(),
        'upload' => (new moodle_url('/local/retanipage_builder/upload.php'))->out(false),
        'edit' => (new moodle_url('/local/retanipage_builder/edit.php'))->out(false),
    ],
    'maxbytes' => files::options()['maxbytes'],
    'user' => ['initials' => core_text::strtoupper(core_text::substr($USER->firstname, 0, 1) .
        core_text::substr($USER->lastname, 0, 1))],
    'sitename' => format_string($SITE->shortname),
];

echo $OUTPUT->header();
// The builder is a React app (js/esm/src/builder/Builder.tsx), mounted by core/react_autoinit.
echo html_writer::div(
    html_writer::react_component('@moodle/lms/local_retanipage_builder/builder/Builder', $config),
    'rpb-builder-mount',
);
echo $OUTPUT->footer();
