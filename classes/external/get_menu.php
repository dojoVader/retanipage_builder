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
use local_retanipage_builder\local\menu_manager;

/**
 * Get a menu tree with its mega menu settings.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class get_menu extends external_api {
    /**
     * Parameters.
     *
     * @return external_function_parameters
     */
    public static function execute_parameters(): external_function_parameters {
        return new external_function_parameters([
            'handle' => new external_value(PARAM_ALPHANUMEXT, 'Menu handle', VALUE_DEFAULT, 'main'),
        ]);
    }

    /**
     * Get a menu tree with its mega menu settings.
     *
     * @param string $handle
     * @return array
     */
    public static function execute(string $handle = 'main'): array {
        $params = self::validate_parameters(self::execute_parameters(), ['handle' => $handle]);
        $context = context_system::instance();
        self::validate_context($context);
        require_capability('local/retanipage_builder:managenavigation', $context);
        $menu = menu_manager::get_menu($params['handle']);
        if (!$menu) {
            throw new \moodle_exception('errormenunotfound', 'local_retanipage_builder', '', $params['handle']);
        }
        return ['data' => json_encode([
            'menu' => [
                'id' => (int) $menu->id, 'name' => $menu->name, 'handle' => $menu->handle, 'location' => $menu->location,
                'enabled' => !empty($menu->enabled), 'maxdepth' => (int) $menu->maxdepth,
            ],
            'tree' => menu_manager::get_tree((int) $menu->id),
            'menus' => menu_manager::menus(),
            'pages' => menu_manager::page_options(),
        ])];
    }

    /**
     * Return structure.
     *
     * @return external_single_structure
     */
    public static function execute_returns(): external_single_structure {
        return new external_single_structure([
            'data' => new external_value(PARAM_RAW, 'JSON: menu, tree, menus, pages'),
        ]);
    }
}
