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

namespace local_retanipage_builder\local;

/**
 * Validates block data coming from the builder and converts between the client shape and DB records.
 *
 * Client shape: id, type, region, visible, content{}, style{}, customcss, art{kind,color,seed}|null.
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class block_data {
    /** @var array Allowed style keys: [type, options or [min, max]]. */
    private const STYLE = [
        'w' => ['enum', block_types::WIDTHS],
        'bg' => ['enum', block_types::TONES],
        'pad' => ['enum', ['S', 'M', 'L']],
        'radius' => ['int', [0, 40]],
        'inner' => ['enum', ['Square', 'Soft', 'Round']],
        'bgc' => ['color'],
        'fg' => ['color'],
        'bc' => ['color'],
        'padpx' => ['int', [0, 96]],
        'bs' => ['enum', ['Auto', 'Solid', 'Dashed', 'None']],
        'bw' => ['int', [0, 12]],
        'shadow' => ['enum', ['None', 'Soft', 'Medium', 'Hard']],
        'opacity' => ['int', [10, 100]],
        'scale' => ['int', [70, 140]],
        'font' => ['enum', ['Sans', 'Serif', 'Mono']],
        'mt' => ['int', [0, 96]],
    ];

    /** @var string[] Content keys that hold link targets. */
    private const URL_KEYS = ['ctaurl', 'url'];

    /**
     * Clean a link target: a site relative path or an http(s) URL. Returns '' when invalid.
     *
     * @param mixed $url
     * @return string
     */
    public static function clean_url($url): string {
        $url = trim((string) $url);
        if ($url === '') {
            return '';
        }
        if (preg_match('#^/(?![/\\\\])#', $url)) {
            return clean_param($url, PARAM_LOCALURL) !== '' ? $url : '';
        }
        $clean = clean_param($url, PARAM_URL);
        return preg_match('#^https?://#i', $clean) ? $clean : '';
    }

    /**
     * Resolve a cleaned link target to an absolute URL.
     *
     * @param string $url
     * @return string
     */
    public static function absolute_url(string $url): string {
        global $CFG;
        if ($url === '') {
            return '';
        }
        return $url[0] === '/' ? $CFG->wwwroot . $url : $url;
    }

    /**
     * Normalise one block from the client.
     *
     * @param array $raw
     * @return array Block in the client shape, with only known, valid values.
     */
    public static function normalise(array $raw): array {
        $type = (string) ($raw['type'] ?? '');
        if (!block_types::exists($type)) {
            if (!empty($raw['locked']) && block_types::valid_key($type)) {
                return self::normalise_locked($raw);
            }
            throw new \invalid_parameter_exception('Unknown block type: ' . $type);
        }
        $blocktype = block_types::get($type);
        $def = $blocktype->make();
        $block = $def;
        $block['id'] = is_numeric($raw['id'] ?? null) ? (int) $raw['id'] : 0;
        $block['clientid'] = (string) ($raw['clientid'] ?? $raw['id'] ?? '');
        $block['region'] = in_array($raw['region'] ?? '', block_types::REGIONS, true) ? $raw['region'] : 'main';
        $block['visible'] = !array_key_exists('visible', $raw) || !empty($raw['visible']);

        $content = is_array($raw['content'] ?? null) ? $raw['content'] : [];
        $lists = $blocktype->list_schemas();
        foreach ($def['content'] as $key => $default) {
            if (isset($lists[$key])) {
                $block['content'][$key] = self::normalise_list($content[$key] ?? $default, $lists[$key]);
                continue;
            }
            if (!array_key_exists($key, $content)) {
                continue;
            }
            $value = $content[$key];
            if ($key === 'instanceid') {
                // Moodle block instance; checked against block_instances by moodle_blocks::ensure_instance().
                $block['content'][$key] = max(0, (int) $value);
            } else {
                $block['content'][$key] = self::clean_value((string) $key, $value, $default);
            }
        }
        if (isset($block['content']['imgsource'])) {
            $block['content']['imgsource'] = ($block['content']['imgsource'] === 'file') ? 'file' : 'abstract';
            // A freshly uploaded image waiting in the user's draft area.
            $block['content']['draftitemid'] = (int) ($content['draftitemid'] ?? 0);
        }

        $block['style'] = self::normalise_style($block['style'], is_array($raw['style'] ?? null) ? $raw['style'] : []);
        $block['customcss'] = css::declarations($raw['customcss'] ?? '');
        if ($def['art'] !== null) {
            $art = is_array($raw['art'] ?? null) ? $raw['art'] : [];
            $block['art'] = [
                'kind' => art::kind($art['kind'] ?? $def['art']['kind']),
                'color' => art::color($art['color'] ?? $def['art']['color']),
                'seed' => art::seed($art['seed'] ?? $def['art']['seed']),
            ];
        }
        return $block;
    }

    /**
     * Clean one scalar content value, typed by its default.
     *
     * @param string $key Content key; keys ending in "url" hold link targets.
     * @param mixed $value
     * @param mixed $default
     * @return bool|int|string
     */
    private static function clean_value(string $key, $value, $default) {
        if (is_bool($default)) {
            return !empty($value);
        }
        if (is_int($default)) {
            return max(1, min(200, (int) $value));
        }
        if (is_array($value)) {
            return is_string($default) ? $default : '';
        }
        if (in_array($key, self::URL_KEYS, true) || str_ends_with($key, 'url')) {
            return self::clean_url($value);
        }
        return \core_text::substr(clean_param((string) $value, PARAM_RAW_TRIMMED), 0, 5000);
    }

    /**
     * Normalise a repeatable list.
     *
     * Every item gets a stable key (used to store its image). An item sub key named "image" says whether the item
     * has an uploaded image ('file' or ''); a fresh upload comes with draftitemid.
     *
     * @param mixed $value
     * @param array $schema Sub key => default value.
     * @return array
     */
    public static function normalise_list($value, array $schema): array {
        if (!is_array($value)) {
            return [];
        }
        $out = [];
        $seen = [];
        foreach (array_slice(array_values($value), 0, blocks\block_type::MAX_ITEMS) as $item) {
            if (!is_array($item)) {
                continue;
            }
            $key = (string) ($item['key'] ?? '');
            if (!preg_match('/^[a-z0-9]{4,16}$/', $key) || isset($seen[$key])) {
                $key = substr(bin2hex(random_bytes(6)), 0, 10);
            }
            $seen[$key] = true;
            $clean = ['key' => $key];
            foreach ($schema as $sub => $default) {
                if ($sub === 'key') {
                    continue;
                }
                $clean[$sub] = array_key_exists($sub, $item) ? self::clean_value((string) $sub, $item[$sub], $default) : $default;
            }
            if (array_key_exists('image', $schema)) {
                $clean['image'] = $clean['image'] === 'file' ? 'file' : '';
                $clean['draftitemid'] = max(0, (int) ($item['draftitemid'] ?? 0));
                if ($clean['draftitemid']) {
                    $clean['image'] = 'file';
                }
            }
            $out[] = $clean;
        }
        return $out;
    }

    /**
     * Normalise style values.
     *
     * @param array $style Defaults.
     * @param array $raw
     * @return array
     */
    private static function normalise_style(array $style, array $raw): array {
        foreach (self::STYLE as $key => $rule) {
            if (!array_key_exists($key, $raw) || $raw[$key] === null || $raw[$key] === '') {
                continue;
            }
            $value = $raw[$key];
            if ($rule[0] === 'enum') {
                $options = $rule[1];
                $value = is_int($options[0]) ? (int) $value : (string) $value;
                if (in_array($value, $options, true)) {
                    $style[$key] = $value;
                }
            } else if ($rule[0] === 'int') {
                $style[$key] = max($rule[1][0], min($rule[1][1], (int) $value));
            } else if ($rule[0] === 'color' && ($color = css::color($value)) !== '') {
                $style[$key] = $color;
            }
        }
        return $style;
    }

    /**
     * Keep a block whose type is not installed, unchanged, so saving the page does not lose it.
     *
     * Its content is stored as it came and is never rendered.
     *
     * @param array $raw
     * @return array
     */
    private static function normalise_locked(array $raw): array {
        $content = is_array($raw['content'] ?? null) ? $raw['content'] : [];
        unset($content['draftitemid'], $content['imageurl']);
        $json = json_encode($content);
        if ($json === false || strlen($json) > 200000) {
            $content = [];
        }
        $art = is_array($raw['art'] ?? null) && !empty($raw['art']['kind']) ? $raw['art'] : null;
        return [
            'id' => is_numeric($raw['id'] ?? null) ? (int) $raw['id'] : 0,
            'clientid' => (string) ($raw['clientid'] ?? $raw['id'] ?? ''),
            'type' => (string) $raw['type'],
            'locked' => true,
            'region' => in_array($raw['region'] ?? '', block_types::REGIONS, true) ? $raw['region'] : 'main',
            'visible' => !array_key_exists('visible', $raw) || !empty($raw['visible']),
            'content' => $content,
            'style' => self::normalise_style(
                ['w' => 12, 'bg' => 'White', 'pad' => 'M'],
                is_array($raw['style'] ?? null) ? $raw['style'] : []
            ),
            'customcss' => css::declarations($raw['customcss'] ?? ''),
            'art' => $art ? ['kind' => art::kind($art['kind'] ?? ''), 'color' => art::color($art['color'] ?? ''),
                'seed' => art::seed($art['seed'] ?? 1)] : null,
        ];
    }

    /**
     * Build a DB record from a normalised block.
     *
     * @param array $block
     * @param int $pageid
     * @param int $sortorder
     * @return \stdClass
     */
    public static function to_record(array $block, int $pageid, int $sortorder): \stdClass {
        $content = self::strip_transient($block['content']);
        return (object) [
            'pageid' => $pageid,
            'region' => $block['region'],
            'source' => !empty($block['locked']) ? 'retani' : block_types::get($block['type'])->source(),
            'blocktype' => $block['type'],
            'sortorder' => $sortorder,
            'visible' => $block['visible'] ? 1 : 0,
            'content' => json_encode($content),
            'style' => json_encode($block['style']),
            'customcss' => $block['customcss'],
            'artkind' => $block['art']['kind'] ?? null,
            'artcolor' => $block['art']['color'] ?? null,
            'artseed' => $block['art']['seed'] ?? null,
        ];
    }

    /**
     * Content without the values that only live in the editor (pending uploads and image previews).
     *
     * @param array $content
     * @return array
     */
    public static function strip_transient(array $content): array {
        unset($content['draftitemid'], $content['imageurl']);
        foreach ($content as $key => $value) {
            if (is_array($value) && array_is_list($value)) {
                foreach ($value as $i => $item) {
                    if (is_array($item)) {
                        unset($item['draftitemid'], $item['imageurl']);
                        $content[$key][$i] = $item;
                    }
                }
            }
        }
        return $content;
    }

    /**
     * Convert a DB record (or snapshot entry) to the client shape.
     *
     * A block whose type is not installed comes back locked (see normalise_locked()).
     *
     * @param \stdClass|array $record
     * @return array|null Null when the record is unusable.
     */
    public static function from_record($record): ?array {
        $record = (object) $record;
        if (!block_types::valid_key((string) $record->blocktype)) {
            return null;
        }
        $content = json_decode((string) ($record->content ?? ''), true);
        $style = json_decode((string) ($record->style ?? ''), true);
        return self::normalise([
            'id' => (int) ($record->id ?? 0),
            'type' => $record->blocktype,
            'region' => $record->region ?? 'main',
            'visible' => !empty($record->visible),
            'content' => is_array($content) ? $content : [],
            'style' => is_array($style) ? $style : [],
            'customcss' => $record->customcss ?? '',
            'art' => ['kind' => $record->artkind ?? null, 'color' => $record->artcolor ?? null, 'seed' => $record->artseed ?? null],
            'locked' => true,
        ]);
    }
}
