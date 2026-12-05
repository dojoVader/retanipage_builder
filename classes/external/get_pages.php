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

namespace local_retanipage_builder\external;

use core_external\external_api;
use core_external\external_function_parameters;
use core_external\external_multiple_structure;
use core_external\external_single_structure;
use core_external\external_value;
use core\context\system as context_system;
use local_retanipage_builder\local\page_manager;

/**
 * List pages with search, status filter and paging.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class get_pages extends external_api {
    /**
     * Parameters.
     *
     * @return external_function_parameters
     */
    public static function execute_parameters(): external_function_parameters {
        return new external_function_parameters([
            'query' => new external_value(PARAM_TEXT, 'Search in title and slug', VALUE_DEFAULT, ''),
            'status' => new external_value(PARAM_ALPHA, 'all, draft, published or archived', VALUE_DEFAULT, 'all'),
            'page' => new external_value(PARAM_INT, 'Zero based page number', VALUE_DEFAULT, 0),
            'perpage' => new external_value(PARAM_INT, 'Rows per page', VALUE_DEFAULT, 8),
        ]);
    }

    /**
     * List pages with search, status filter and paging.
     *
     * @param string $query
     * @param string $status
     * @param int $page
     * @param int $perpage
     * @return array
     */
    public static function execute(string $query = '', string $status = 'all', int $page = 0, int $perpage = 8): array {
        $params = self::validate_parameters(self::execute_parameters(), [
            'query' => $query,
            'status' => $status,
            'page' => $page,
            'perpage' => $perpage,
        ]);
        $context = context_system::instance();
        self::validate_context($context);
        require_capability('local/retanipage_builder:managepages', $context);
        $perpage = max(1, min(100, $params['perpage']));
        $result = page_manager::search($params['query'], $params['status'], max(0, $params['page']), $perpage);
        $pages = (int) max(1, ceil($result['total'] / $perpage));
        if ($params['page'] >= $pages && $result['total']) {
            $result = page_manager::search($params['query'], $params['status'], $pages - 1, $perpage);
            $params['page'] = $pages - 1;
        }
        $rows = array_map(fn($row) => array_intersect_key($row, array_flip(['id', 'title', 'slug', 'status',
            'statuslabel', 'ispublished', 'isarchived', 'visibleto', 'author', 'initials', 'modified', 'modifiedago', 'views',
            'art', 'editurl', 'viewurl'])), page_manager::list_rows($result['pages']));
        return [
            'total' => $result['total'],
            'page' => max(0, $params['page']),
            'perpage' => $perpage,
            'counts' => page_manager::counts(),
            'rows' => $rows,
        ];
    }

    /**
     * Return structure.
     *
     * @return external_single_structure
     */
    public static function execute_returns(): external_single_structure {
        return new external_single_structure([
            'total' => new external_value(PARAM_INT, 'Matching pages'),
            'page' => new external_value(PARAM_INT, 'Current page'),
            'perpage' => new external_value(PARAM_INT, 'Rows per page'),
            'counts' => new external_single_structure([
                'all' => new external_value(PARAM_INT, 'All pages'),
                'draft' => new external_value(PARAM_INT, 'Drafts'),
                'published' => new external_value(PARAM_INT, 'Published'),
                'archived' => new external_value(PARAM_INT, 'Archived'),
            ]),
            'rows' => new external_multiple_structure(new external_single_structure([
                'id' => new external_value(PARAM_INT, 'Page id'),
                'title' => new external_value(PARAM_TEXT, 'Title'),
                'slug' => new external_value(PARAM_TEXT, 'Slug'),
                'status' => new external_value(PARAM_ALPHA, 'Status'),
                'statuslabel' => new external_value(PARAM_TEXT, 'Status label'),
                'ispublished' => new external_value(PARAM_BOOL, 'Published'),
                'isarchived' => new external_value(PARAM_BOOL, 'Archived'),
                'visibleto' => new external_value(PARAM_TEXT, 'Audience label'),
                'author' => new external_value(PARAM_TEXT, 'Author name'),
                'initials' => new external_value(PARAM_TEXT, 'Author initials'),
                'modified' => new external_value(PARAM_TEXT, 'Modified date'),
                'modifiedago' => new external_value(PARAM_TEXT, 'Time since modified'),
                'views' => new external_value(PARAM_INT, 'Views'),
                'art' => new external_value(PARAM_RAW, 'Thumbnail data URI'),
                'editurl' => new external_value(PARAM_URL, 'Builder URL'),
                'viewurl' => new external_value(PARAM_URL, 'Public URL'),
            ])),
        ]);
    }
}
