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
use local_retanipage_builder\local\block_renderer;
use local_retanipage_builder\local\moodle_blocks;

/**
 * Render blocks for the builder canvas.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class render_blocks extends external_api {
    /**
     * Parameters.
     *
     * @return external_function_parameters
     */
    public static function execute_parameters(): external_function_parameters {
        return new external_function_parameters([
            'blocks' => new external_value(PARAM_RAW, 'JSON array of blocks; each needs a key'),
            'pageid' => new external_value(PARAM_INT, 'Builder page id, 0 for a page not saved yet', VALUE_DEFAULT, 0),
        ]);
    }

    /**
     * Render blocks for the builder canvas.
     *
     * Moodle blocks get a block instance when they do not have one yet; its id is returned so the builder keeps it.
     *
     * @param string $blocks
     * @param int $pageid
     * @return array
     */
    public static function execute(string $blocks, int $pageid = 0): array {
        $params = self::validate_parameters(self::execute_parameters(), ['blocks' => $blocks, 'pageid' => $pageid]);
        $context = context_system::instance();
        self::validate_context($context);
        require_capability('local/retanipage_builder:managepages', $context);
        $blocks = json_decode($params['blocks'], true);
        if (!is_array($blocks)) {
            throw new \invalid_parameter_exception('blocks must be a JSON array');
        }
        $renderer = new block_renderer(true);
        $out = [];
        foreach (array_slice($blocks, 0, 100) as $raw) {
            if (!is_array($raw)) {
                continue;
            }
            $key = (string) ($raw['key'] ?? '');
            $result = ['key' => $key, 'html' => '', 'js' => '', 'instanceid' => 0];
            try {
                $block = block_data::normalise($raw);
                if ($blockname = moodle_blocks::blockname($block['type'])) {
                    $block['content']['instanceid'] = moodle_blocks::ensure_instance(
                        $blockname,
                        (int) $block['content']['instanceid'],
                        $params['pageid']
                    );
                    $result['instanceid'] = $block['content']['instanceid'];
                }
                $result = array_merge($result, $renderer->render_with_js($block));
            } catch (\invalid_parameter_exception $e) {
                $result['html'] = '';
            }
            $out[] = $result;
        }
        return ['blocks' => $out];
    }

    /**
     * Return structure.
     *
     * @return external_single_structure
     */
    public static function execute_returns(): external_single_structure {
        return new external_single_structure([
            'blocks' => new external_multiple_structure(new external_single_structure([
                'key' => new external_value(PARAM_RAW, 'Key sent by the client'),
                'html' => new external_value(PARAM_RAW, 'Rendered HTML'),
                'js' => new external_value(PARAM_RAW, 'JavaScript a Moodle block needs, run after inserting the HTML'),
                'instanceid' => new external_value(PARAM_INT, 'Moodle block instance id, 0 for other blocks'),
            ])),
        ]);
    }
}
