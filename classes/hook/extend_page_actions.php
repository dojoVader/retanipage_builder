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

namespace local_retanipage_builder\hook;

/**
 * Lets other plugins add actions to a page's row menu in the page list.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\core\attribute\label('Lets other plugins add actions to pages in the Retani page list.')]
#[\core\attribute\tags('local_retanipage_builder')]
final class extend_page_actions {
    /** @var array[] Actions: label, url. */
    private array $actions = [];

    /**
     * Constructor.
     *
     * @param \stdClass $page The page record.
     */
    public function __construct(
        /** @var \stdClass The page record. */
        public readonly \stdClass $page,
    ) {
    }

    /**
     * Add an action link.
     *
     * @param string $label
     * @param \core\url $url
     */
    public function add(string $label, \core\url $url): void {
        $this->actions[] = ['label' => $label, 'url' => $url->out(false)];
    }

    /**
     * Added actions.
     *
     * @return array[]
     */
    public function get_actions(): array {
        return $this->actions;
    }
}
