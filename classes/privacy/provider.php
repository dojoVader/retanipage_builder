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

namespace local_retanipage_builder\privacy;

use core_privacy\local\metadata\collection;
use core_privacy\local\request\approved_contextlist;
use core_privacy\local\request\approved_userlist;
use core_privacy\local\request\contextlist;
use core_privacy\local\request\transform;
use core_privacy\local\request\userlist;
use core_privacy\local\request\writer;

/**
 * Privacy provider. Pages are site content; the plugin only records who wrote and changed them.
 *
 * On deletion, authorship is anonymised rather than deleting the pages.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class provider implements
    \core_privacy\local\metadata\provider,
    \core_privacy\local\request\core_userlist_provider,
    \core_privacy\local\request\plugin\provider {
    #[\Override]
    public static function get_metadata(collection $collection): collection {
        $collection->add_database_table('local_retani_page', [
            'title' => 'privacy:metadata:page:title',
            'authorid' => 'privacy:metadata:page:authorid',
            'modifiedby' => 'privacy:metadata:page:modifiedby',
            'timemodified' => 'privacy:metadata:page:timemodified',
        ], 'privacy:metadata:page');
        $collection->add_database_table('local_retani_pagerev', [
            'title' => 'privacy:metadata:pagerev:title',
            'userid' => 'privacy:metadata:pagerev:userid',
            'timecreated' => 'privacy:metadata:pagerev:timecreated',
        ], 'privacy:metadata:pagerev');
        return $collection;
    }

    /**
     * Whether a user is recorded anywhere.
     *
     * @param int $userid
     * @return bool
     */
    private static function has_data(int $userid): bool {
        global $DB;
        return $DB->record_exists_select('local_retani_page', 'authorid = ? OR modifiedby = ?', [$userid, $userid])
            || $DB->record_exists('local_retani_pagerev', ['userid' => $userid]);
    }

    #[\Override]
    public static function get_contexts_for_userid(int $userid): contextlist {
        $contextlist = new contextlist();
        if (self::has_data($userid)) {
            $contextlist->add_system_context();
        }
        return $contextlist;
    }

    #[\Override]
    public static function get_users_in_context(userlist $userlist) {
        if ($userlist->get_context()->contextlevel != CONTEXT_SYSTEM) {
            return;
        }
        $userlist->add_from_sql('authorid', 'SELECT authorid FROM {local_retani_page}', []);
        $userlist->add_from_sql('modifiedby', 'SELECT modifiedby FROM {local_retani_page}', []);
        $userlist->add_from_sql('userid', 'SELECT userid FROM {local_retani_pagerev}', []);
    }

    #[\Override]
    public static function export_user_data(approved_contextlist $contextlist) {
        global $DB;
        $userid = (int) $contextlist->get_user()->id;
        foreach ($contextlist->get_contexts() as $context) {
            if ($context->contextlevel != CONTEXT_SYSTEM) {
                continue;
            }
            $pages = $DB->get_records_select('local_retani_page', 'authorid = ? OR modifiedby = ?', [$userid, $userid]);
            $revisions = $DB->get_records('local_retani_pagerev', ['userid' => $userid], 'timecreated');
            $data = (object) [
                'pages' => array_values(array_map(fn($p) => [
                    'title' => $p->title,
                    'slug' => $p->slug,
                    'author' => transform::yesno($p->authorid == $userid),
                    'lastmodifiedbyyou' => transform::yesno($p->modifiedby == $userid),
                    'timemodified' => transform::datetime($p->timemodified),
                ], $pages)),
                'revisions' => array_values(array_map(fn($r) => [
                    'title' => $r->title,
                    'note' => $r->note,
                    'timecreated' => transform::datetime($r->timecreated),
                ], $revisions)),
            ];
            writer::with_context($context)->export_data([get_string('pluginname', 'local_retanipage_builder')], $data);
        }
    }

    /**
     * Anonymise the records of some users.
     *
     * @param int[] $userids
     */
    private static function anonymise(array $userids): void {
        global $DB;
        if (!$userids) {
            return;
        }
        [$in, $params] = $DB->get_in_or_equal($userids);
        $DB->execute("UPDATE {local_retani_page} SET authorid = 0 WHERE authorid $in", $params);
        $DB->execute("UPDATE {local_retani_page} SET modifiedby = 0 WHERE modifiedby $in", $params);
        $DB->execute("UPDATE {local_retani_pagerev} SET userid = 0 WHERE userid $in", $params);
    }

    #[\Override]
    public static function delete_data_for_all_users_in_context(\context $context) {
        global $DB;
        if ($context->contextlevel != CONTEXT_SYSTEM) {
            return;
        }
        $DB->execute('UPDATE {local_retani_page} SET authorid = 0, modifiedby = 0');
        $DB->execute('UPDATE {local_retani_pagerev} SET userid = 0');
    }

    #[\Override]
    public static function delete_data_for_user(approved_contextlist $contextlist) {
        foreach ($contextlist->get_contexts() as $context) {
            if ($context->contextlevel == CONTEXT_SYSTEM) {
                self::anonymise([(int) $contextlist->get_user()->id]);
            }
        }
    }

    #[\Override]
    public static function delete_data_for_users(approved_userlist $userlist) {
        if ($userlist->get_context()->contextlevel == CONTEXT_SYSTEM) {
            self::anonymise($userlist->get_userids());
        }
    }
}
