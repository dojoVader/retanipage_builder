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
use local_retanipage_builder\local\block_data;
use local_retanipage_builder\local\page_manager;

/**
 * Get the snapshot of one revision, ready to load into the builder.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class get_revision extends external_api {
    /**
     * Parameters.
     *
     * @return external_function_parameters
     */
    public static function execute_parameters(): external_function_parameters {
        return new external_function_parameters([
            'id' => new external_value(PARAM_INT, 'Revision id'),
        ]);
    }

    /**
     * Get the snapshot of one revision, ready to load into the builder.
     *
     * @param int $id
     * @return array
     */
    public static function execute(int $id): array {
        $params = self::validate_parameters(self::execute_parameters(), ['id' => $id]);
        $context = context_system::instance();
        self::validate_context($context);
        require_capability('local/retanipage_builder:managepages', $context);
        \local_retanipage_builder\local\feature::require('revisions');
        global $DB;
        $rev = $DB->get_record('local_retani_pagerev', ['id' => $params['id']], 'id, pageid', MUST_EXIST);
        page_manager::get_page((int) $rev->pageid);
        $snapshot = page_manager::get_snapshot((int) $rev->id) ?? [];
        // Blocks that no longer exist in the working copy are restored as new blocks.
        $existing = $DB->get_records_menu('local_retani_block', ['pageid' => $rev->pageid], '', 'id, id AS bid');
        $blocks = [];
        foreach ($snapshot['blocks'] ?? [] as $raw) {
            try {
                $block = block_data::normalise($raw);
            } catch (\invalid_parameter_exception $e) {
                continue;
            }
            if (!isset($existing[$block['id']])) {
                $block['id'] = 0;
            }
            unset($block['clientid'], $block['content']['draftitemid']);
            $blocks[] = $block;
        }
        return ['data' => json_encode(['page' => $snapshot['page'] ?? [], 'access' => $snapshot['access'] ?? [],
            'blocks' => $blocks])];
    }

    /**
     * Return structure.
     *
     * @return external_single_structure
     */
    public static function execute_returns(): external_single_structure {
        return new external_single_structure([
            'data' => new external_value(PARAM_RAW, 'JSON: page, access, blocks'),
        ]);
    }
}
