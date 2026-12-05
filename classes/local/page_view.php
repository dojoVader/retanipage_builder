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
use core\exception\moodle_exception;
use core\url;
use local_retanipage_builder\event\page_viewed;
use local_retanipage_builder\hook_callbacks;

/**
 * Shows a builder page to its audience. Used by the route /pages/{slug} and by the older view.php.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class page_view {
    /**
     * Set up $PAGE for a builder page and return the whole HTML document.
     *
     * @param \stdClass|null $page Page record, null when no page matched.
     * @param string $slug Requested slug, for the not found page.
     * @param bool $preview Show the working copy instead of the published version (managers only).
     * @return string
     * @throws moodle_exception When the page does not exist or the user cannot see it.
     */
    public static function render(?\stdClass $page, string $slug, bool $preview): string {
        global $DB, $PAGE, $OUTPUT, $SITE;

        $PAGE->set_context(context_system::instance());
        if (!$page) {
            $PAGE->set_url(page_manager::view_url((object) ['slug' => $slug]));
            throw new moodle_exception('pagenotfound', 'local_retanipage_builder');
        }
        $url = page_manager::view_url($page);
        if ($preview) {
            $url->param('preview', 1);
        }
        $PAGE->set_url($url);

        if (!page_manager::can_view($page)) {
            if (!isloggedin() || isguestuser()) {
                require_login();
            }
            throw new moodle_exception('pagenotavailable', 'local_retanipage_builder');
        }

        $canmanage = page_manager::can_manage();
        $preview = $preview && $canmanage;
        $live = page_manager::live($page, $preview);
        $data = $live['page'];

        // The theme's front page layout: the landing page header and footer around the page.
        $PAGE->set_pagelayout('frontpage');
        $PAGE->add_body_class('rpb-page rpb-layout-' . $data['layout']);
        $PAGE->set_title(format_string($data['seotitle'] !== '' ? $data['seotitle'] : $data['title']));
        $PAGE->set_heading(format_string($SITE->fullname));
        $PAGE->navbar->add(format_string($data['title']), $url);
        hook_callbacks::set_seo(
            $data['seodescription'] !== '' ? $data['seodescription'] : $data['summary'],
            $data['noindex'] || $page->status !== 'published'
        );

        if (!$canmanage) {
            $DB->execute('UPDATE {local_retani_page} SET views = views + 1 WHERE id = ?', [$page->id]);
        }
        page_viewed::create_from_page($page)->trigger();

        $html = $OUTPUT->header();
        if ($canmanage) {
            $message = null;
            if ($preview) {
                $message = 'previewworkingcopy';
            } else if ($page->status !== 'published') {
                $message = 'notice_' . $page->status;
            } else if (page_manager::has_unpublished_changes($page)) {
                $message = 'notice_changes';
            }
            if ($message) {
                $editurl = new url('/local/retanipage_builder/edit.php', ['id' => $page->id]);
                $html .= $OUTPUT->notification(get_string($message, 'local_retanipage_builder') . ' ' .
                    \html_writer::link($editurl, get_string('editpage', 'local_retanipage_builder')), 'info', false);
            }
        }
        $html .= (new block_renderer(false))->render_page($live);
        $html .= $OUTPUT->footer();
        return $html;
    }
}
