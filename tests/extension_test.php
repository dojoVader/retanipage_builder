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

namespace local_retanipage_builder;

use local_retanipage_builder\local\block_data;
use local_retanipage_builder\local\block_renderer;
use local_retanipage_builder\local\block_types;
use local_retanipage_builder\local\page_manager;

/**
 * Tests of the extension points other plugins use, and of blocks whose plugin is missing.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[\PHPUnit\Framework\Attributes\CoversClass(\local_retanipage_builder\local\block_types::class)]
#[\PHPUnit\Framework\Attributes\CoversClass(\local_retanipage_builder\local\block_data::class)]
final class extension_test extends \advanced_testcase {
    #[\Override]
    protected function setUp(): void {
        parent::setUp();
        $this->resetAfterTest();
        $this->setAdminUser();
        block_types::reset();
        local\feature::reset();
    }

    /**
     * The free blocks are always there, in their palette groups.
     */
    public function test_free_blocks(): void {
        foreach (['heading', 'text', 'listing', 'quote', 'notice', 'divider', 'spacer'] as $type) {
            $this->assertSame('text', block_types::get($type)->group(), $type);
        }
        foreach (['hero', 'button', 'image', 'table'] as $type) {
            $this->assertSame('layout', block_types::get($type)->group(), $type);
        }
    }

    /**
     * A stored block whose type is not installed is kept, hidden from visitors and shown locked to editors.
     */
    public function test_locked_block_kept(): void {
        global $DB, $PAGE;
        $PAGE->set_url('/');
        $result = page_manager::save(
            ['id' => 0, 'title' => 'Locked', 'slug' => 'locked'],
            [block_types::make('text'), block_types::make('heading')]
        );
        $pageid = $result['page']['id'];
        $DB->set_field('local_retani_block', 'blocktype', 'gone_block', ['pageid' => $pageid, 'blocktype' => 'heading']);
        $DB->set_field('local_retani_block', 'content', json_encode(['secret' => 'kept']), ['blocktype' => 'gone_block']);

        $blocks = page_manager::get_blocks($pageid);
        $this->assertCount(2, $blocks);
        $locked = array_values(array_filter($blocks, fn($b) => !empty($b['locked'])))[0];
        $this->assertSame('gone_block', $locked['type']);

        $this->assertSame('', (new block_renderer(false))->render($locked));
        $this->assertStringContainsString('rpb-locked', (new block_renderer(true))->render($locked));

        page_manager::save(page_manager::export_page(page_manager::get_page($pageid)), $blocks);
        $content = $DB->get_field('local_retani_block', 'content', ['pageid' => $pageid, 'blocktype' => 'gone_block']);
        $this->assertSame(['secret' => 'kept'], json_decode($content, true));
    }

    /**
     * An unknown type from the browser is refused unless it is a kept locked block with a valid key.
     */
    public function test_unknown_type_refused(): void {
        $this->assertTrue(block_data::normalise(['type' => 'gone_block', 'locked' => true])['locked']);
        $this->expectException(\invalid_parameter_exception::class);
        block_data::normalise(['type' => 'gone_block']);
    }

    /**
     * The free table block splits rows and cells.
     */
    public function test_table_block(): void {
        $block = block_data::normalise(block_types::make('table', ['rows' => "A | B\n1 | 2\n\n3 | 4"]));
        $data = block_types::get('table')->export_for_template($block, new block_renderer());
        $this->assertSame('A', $data['head'][0]['text']);
        $this->assertCount(2, $data['rows']);
    }
}
