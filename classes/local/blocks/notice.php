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

namespace local_retanipage_builder\local\blocks;

use local_retanipage_builder\local\block_renderer;

/**
 * Notice: an info, success, warning or danger callout.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class notice extends retani_block {
    #[\Override]
    public function sortorder(): int {
        return 36;
    }

    #[\Override]
    public function icon(): string {
        return 'M12 3l10 18H2zM12 10v4M12 17h.01';
    }

    #[\Override]
    public function default_surface(): string {
        return 'None';
    }

    #[\Override]
    public function default_padding(): string {
        return 'S';
    }

    #[\Override]
    public function default_content(): array {
        return ['kind' => 'info', 'title' => 'Enrolment closes on Friday',
            'body' => 'Register before the deadline to keep your place in the cohort.', 'linklabel' => '', 'url' => ''];
    }

    #[\Override]
    public function content_fields(): array {
        return [
            self::f('content.kind', 'seg', 'noticekind', ['opts' => self::opts(['info' => 'noticeinfo',
                'success' => 'noticesuccess', 'warning' => 'noticewarning', 'danger' => 'noticedanger'])]),
            self::f('content.title', 'text', 'title'),
            self::f('content.body', 'area', 'body', ['rows' => 4]),
            self::f('content.linklabel', 'text', 'linklabel'),
            self::f('content.url', 'text', 'buttonlink', ['hint' => get_string('urlhint', self::C)]),
        ];
    }

    #[\Override]
    public function export_for_template(array $block, block_renderer $renderer): array {
        $c = $block['content'];
        $kind = in_array($c['kind'], ['info', 'success', 'warning', 'danger'], true) ? $c['kind'] : 'info';
        return [
            'p' => $c,
            'kind' => $kind,
            'role' => in_array($kind, ['warning', 'danger'], true) ? 'alert' : 'note',
            'href' => \local_retanipage_builder\local\block_data::absolute_url($c['url'] ?? ''),
        ];
    }
}
