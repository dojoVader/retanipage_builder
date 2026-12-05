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

/**
 * Server-rendered block HTML for the canvas, cached by block signature.
 *
 * The server renderer is the one the live page uses, so the canvas matches it. Only blocks whose data changed are
 * sent, batched and debounced. Moodle blocks come back with the JavaScript they need and, the first time, with the
 * id of the block instance created for them, which is handed to onInstance so the builder keeps it.
 *
 * @module     local_retanipage_builder/builder/useBlockHtml
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {useEffect, useRef, useState} from 'react';
import Pending from '@moodle/lms/core/pending';
import {renderBlocks, showError, signature} from './api';
import type {Block} from './types';

const DELAY = 220;
const CACHE_LIMIT = 300;

/** Rendered output of a block. */
export interface BlockOutput {
    html: string;
    js: string;
}

/**
 * Rendered output of each block, by signature.
 *
 * @param blocks Current blocks.
 * @param pageid Builder page id (0 when not saved yet).
 * @param onInstance Called when the server created a Moodle block instance for a block.
 * @returns Lookup from block to output, undefined while loading.
 */
export default function useBlockHtml(blocks: Block[], pageid: number,
        onInstance: (key: string, instanceid: number) => void): (block: Block) => BlockOutput | undefined {
    const cache = useRef(new Map<string, BlockOutput>());
    const inflight = useRef(new Set<string>());
    const instanceCallback = useRef(onInstance);
    instanceCallback.current = onInstance;
    const [, setVersion] = useState(0);

    useEffect(() => {
        const missing = blocks.filter((b) => {
            const sig = signature(b);
            return !cache.current.has(sig) && !inflight.current.has(sig);
        });
        if (!missing.length) {
            return undefined;
        }
        const timer = window.setTimeout(async() => {
            const sent = new Map(missing.map((b) => [b.key, b]));
            const sigs = new Map(missing.map((b) => [b.key, signature(b)]));
            sigs.forEach((sig) => inflight.current.add(sig));
            const pending = new Pending('local_retanipage_builder/render');
            try {
                const results = await renderBlocks(missing, pageid);
                results.forEach(({key, html, js, instanceid}) => {
                    const block = sent.get(key);
                    if (!block) {
                        return;
                    }
                    if (cache.current.size > CACHE_LIMIT) {
                        cache.current.delete(cache.current.keys().next().value as string);
                    }
                    const output = {html, js};
                    cache.current.set(sigs.get(key) as string, output);
                    if (instanceid && instanceid !== block.content.instanceid) {
                        // Cache under the signature the block has once it remembers its instance.
                        cache.current.set(signature({...block, content: {...block.content, instanceid}}), output);
                        instanceCallback.current(key, instanceid);
                    }
                });
                setVersion((v) => v + 1);
            } catch (e) {
                showError(e);
            } finally {
                sigs.forEach((sig) => inflight.current.delete(sig));
                pending.resolve();
            }
        }, DELAY);
        return () => window.clearTimeout(timer);
    }, [blocks, pageid]);

    return (block: Block) => cache.current.get(signature(block));
}
