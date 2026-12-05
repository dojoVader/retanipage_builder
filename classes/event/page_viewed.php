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

namespace local_retanipage_builder\event;

/**
 * Event triggered when a builder page is viewed.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class page_viewed extends \core\event\base {
    /**
     * Create the event from a page record.
     *
     * @param \stdClass $page
     * @return self
     */
    public static function create_from_page(\stdClass $page): self {
        $event = self::create([
            'objectid' => $page->id,
            'context' => \core\context\system::instance(),
            'other' => ['slug' => $page->slug],
        ]);
        $event->add_record_snapshot('local_retani_page', $page);
        return $event;
    }

    #[\Override]
    protected function init() {
        $this->data['crud'] = 'r';
        $this->data['edulevel'] = self::LEVEL_PARTICIPATING;
        $this->data['objecttable'] = 'local_retani_page';
    }

    #[\Override]
    public static function get_name() {
        return get_string('eventpageviewed', 'local_retanipage_builder');
    }

    #[\Override]
    public function get_description() {
        return "The user with id '$this->userid' viewed the page with id '$this->objectid'.";
    }

    #[\Override]
    public function get_url() {
        return new \core\url('/local/retanipage_builder/view.php', ['id' => $this->objectid]);
    }

    #[\Override]
    public static function get_objectid_mapping() {
        return \core\event\base::NOT_MAPPED;
    }
}
