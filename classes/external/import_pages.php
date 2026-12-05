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
 * Import pages from rows parsed from a JSON or CSV file.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class import_pages extends external_api {
    /**
     * Parameters.
     *
     * @return external_function_parameters
     */
    public static function execute_parameters(): external_function_parameters {
        return new external_function_parameters([
            'items' => new external_value(PARAM_RAW, 'JSON array of rows'),
            'mode' => new external_value(PARAM_ALPHA, 'skip or keep, for slugs that already exist', VALUE_DEFAULT, 'skip'),
            'dryrun' => new external_value(PARAM_BOOL, 'Only report what would happen', VALUE_DEFAULT, false),
        ]);
    }

    /**
     * Import pages from rows parsed from a JSON or CSV file.
     *
     * @param string $items
     * @param string $mode
     * @param bool $dryrun
     * @return array
     */
    public static function execute(string $items, string $mode = 'skip', bool $dryrun = false): array {
        $params = self::validate_parameters(self::execute_parameters(), ['items' => $items, 'mode' => $mode, 'dryrun' => $dryrun]);
        $context = context_system::instance();
        self::validate_context($context);
        require_capability('local/retanipage_builder:managepages', $context);
        \local_retanipage_builder\local\feature::require('importexport');
        $items = json_decode($params['items'], true);
        if (!is_array($items)) {
            throw new \invalid_parameter_exception('items must be a JSON array');
        }
        $result = page_manager::import($items, $params['mode'], $params['dryrun']);
        $result['truncated'] = count($items) > page_manager::IMPORT_LIMIT;
        return $result;
    }

    /**
     * Return structure.
     *
     * @return external_single_structure
     */
    public static function execute_returns(): external_single_structure {
        return new external_single_structure([
            'add' => new external_value(PARAM_INT, 'Pages that will be or were added'),
            'duplicates' => new external_value(PARAM_INT, 'Rows whose slug already exists'),
            'invalid' => new external_value(PARAM_INT, 'Rows skipped because they have no title'),
            'truncated' => new external_value(PARAM_BOOL, 'More rows than the import limit'),
            'created' => new external_multiple_structure(new external_value(PARAM_INT, 'New page id')),
        ]);
    }
}
