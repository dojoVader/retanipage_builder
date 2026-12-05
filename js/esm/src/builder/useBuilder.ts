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
 * Builder state: the document (page + blocks), undo and redo history, selection and block operations.
 *
 * @module     local_retanipage_builder/builder/useBuilder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {useCallback, useRef, useState} from 'react';
import type {MutableRefObject} from 'react';
import type {Block, BlockType, Doc, Region} from './types';

const HISTORY_LIMIT = 80;

/** Padding presets in px, used when the padding slider has not been moved. */
export const PAD: Record<string, number> = {S: 14, M: 20, L: 36};

/** Style values shown when a block has not set them. */
export const STYLE_DEFAULTS: Record<string, string | number> = {radius: 0, inner: 'Square', bgc: '', fg: '', bs: 'Auto',
    bw: 1, bc: '', shadow: 'None', opacity: 100, scale: 100, font: 'Sans', mt: 0};

let counter = 0;

/**
 * Copy a block and give it a client key.
 *
 * @param block Block data from the server or a type's defaults.
 * @returns Keyed block.
 */
export const keyed = (block: Omit<Block, 'key'> | Block): Block => {
    const copy = structuredClone(block) as Block;
    copy.key = copy.id ? `b${copy.id}` : `n${++counter}`;
    return copy;
};

/**
 * Region a block shows in: always main unless the page has sidebars.
 *
 * @param doc The document.
 * @param block The block.
 * @returns Region.
 */
export const regionOf = (doc: Doc, block: Block): Region => doc.page.layout === 'sidebars' ? block.region : 'main';

/**
 * Read a block value by inspector key (content.x, style.x, art.x, region, visible, customcss).
 *
 * @param b Block.
 * @param key Field key.
 * @returns Value.
 */
export const getBlockValue = (b: Block, key: string): any => {
    const [scope, name] = key.split('.');
    if (scope === 'content') {
        return b.content[name];
    }
    if (scope === 'art') {
        return b.art ? (b.art as any)[name] : '';
    }
    if (scope === 'style') {
        if (name === 'padpx') {
            return b.style.padpx ?? PAD[b.style.pad || 'M'];
        }
        if (name === 'w') {
            return String(b.style.w);
        }
        return b.style[name] ?? STYLE_DEFAULTS[name] ?? '';
    }
    return (b as any)[key];
};

/**
 * Write a block value by inspector key.
 *
 * @param b Block (mutated).
 * @param key Field key.
 * @param value New value.
 */
export const setBlockValue = (b: Block, key: string, value: any): void => {
    const [scope, name] = key.split('.');
    if (scope === 'content') {
        b.content[name] = value;
    } else if (scope === 'art') {
        b.art = {...(b.art ?? {kind: 'Orbit', color: 'Lime', seed: 1}), [name]: value};
    } else if (scope === 'style') {
        if (name === 'w') {
            value = Number(value);
        }
        if (name === 'pad') {
            delete b.style.padpx;
        }
        if (value === '' || value === null) {
            delete b.style[name];
        } else {
            b.style[name] = value;
        }
    } else {
        (b as any)[key] = value;
    }
};

/** Builder state and the operations on it. */
export default function useBuilder(initial: Doc, types: Record<string, BlockType>) {
    const [doc, setDoc] = useState<Doc>(initial);
    const [sel, setSel] = useState<string | null>(null);
    const [dirty, setDirty] = useState(false);
    const [historySize, setHistorySize] = useState({undo: 0, redo: 0});
    const hist = useRef<string[]>([]);
    const fut = useRef<string[]>([]);
    const lastCoalesce = useRef<string | null>(null);
    const docRef = useRef(doc);
    docRef.current = doc;
    const selRef = useRef(sel);
    selRef.current = sel;

    const syncSize = () => setHistorySize({undo: hist.current.length, redo: fut.current.length});

    /** Apply a change to a copy of the document, recording undo history. */
    const commit = useCallback((fn: (draft: Doc) => void, coalesce: string | null = null) => {
        const current = docRef.current;
        if (!coalesce || coalesce !== lastCoalesce.current) {
            hist.current.push(JSON.stringify({doc: current, sel: selRef.current}));
            if (hist.current.length > HISTORY_LIMIT) {
                hist.current.shift();
            }
        }
        lastCoalesce.current = coalesce;
        fut.current = [];
        const draft = structuredClone(current);
        fn(draft);
        docRef.current = draft;
        setDoc(draft);
        setDirty(true);
        syncSize();
    }, []);

    const step = useCallback((from: MutableRefObject<string[]>, to: MutableRefObject<string[]>) => {
        const entry = from.current.pop();
        if (!entry) {
            return;
        }
        to.current.push(JSON.stringify({doc: docRef.current, sel: selRef.current}));
        const data = JSON.parse(entry);
        lastCoalesce.current = null;
        docRef.current = data.doc;
        setDoc(data.doc);
        setSel(data.doc.blocks.some((b: Block) => b.key === data.sel) ? data.sel : null);
        setDirty(true);
        syncSize();
    }, []);

    const undo = useCallback(() => step(hist, fut), [step]);
    const redo = useCallback(() => step(fut, hist), [step]);

    /** Replace the document after a save, clearing history (saved blocks get new keys). */
    const reset = useCallback((next: Doc, nextSel: string | null) => {
        hist.current = [];
        fut.current = [];
        lastCoalesce.current = null;
        docRef.current = next;
        setDoc(next);
        setSel(nextSel);
        setDirty(false);
        syncSize();
    }, []);

    /**
     * Change a block outside undo history without marking the page changed: data the server assigned, such as the
     * Moodle block instance created for a new block. Undo and redo states get the same change.
     */
    const patchBlock = useCallback((key: string, fn: (block: Block) => void) => {
        const patchDoc = (d: Doc) => {
            const target = d.blocks.find((x) => x.key === key);
            if (target) {
                fn(target);
            }
        };
        const patchEntry = (entry: string) => {
            const data = JSON.parse(entry);
            patchDoc(data.doc);
            return JSON.stringify(data);
        };
        hist.current = hist.current.map(patchEntry);
        fut.current = fut.current.map(patchEntry);
        const draft = structuredClone(docRef.current);
        patchDoc(draft);
        docRef.current = draft;
        setDoc(draft);
    }, []);

    const select = useCallback((key: string | null) => {
        lastCoalesce.current = null;
        setSel(key);
    }, []);

    /** A new block of a type. */
    const make = (type: string, region: Region = 'main'): Block => {
        const block = keyed({...types[type].defaults, id: 0});
        block.region = docRef.current.page.layout === 'sidebars' ? region : 'main';
        return block;
    };

    const add = (type: string) => {
        const current = docRef.current.blocks.find((b) => b.key === selRef.current);
        const block = make(type, current?.region);
        commit((d) => {
            const i = current ? d.blocks.findIndex((b) => b.key === current.key) + 1 : d.blocks.length;
            d.blocks.splice(i, 0, block);
        });
        setSel(block.key);
    };

    const remove = (key: string) => {
        commit((d) => {
            d.blocks = d.blocks.filter((b) => b.key !== key);
        });
        if (selRef.current === key) {
            setSel(null);
        }
    };

    const duplicate = (key: string) => {
        const source = docRef.current.blocks.find((b) => b.key === key);
        if (!source) {
            return;
        }
        const copy = keyed({...structuredClone(source), id: 0});
        if ('instanceid' in copy.content) {
            // A Moodle block copy gets its own block instance when it is first rendered.
            copy.content.instanceid = 0;
        }
        if (copy.content.imgsource === 'file' && !copy.content.draftitemid) {
            // Uploaded images belong to the source block; the copy starts with artwork until a new upload.
            copy.content.imgsource = 'abstract';
            delete copy.content.imageurl;
        }
        for (const value of Object.values(copy.content)) {
            if (Array.isArray(value)) {
                // Same for the images of list items.
                value.forEach((item) => {
                    if (item && typeof item === 'object' && item.image === 'file' && !item.draftitemid) {
                        item.image = '';
                        delete item.imageurl;
                    }
                });
            }
        }
        commit((d) => {
            d.blocks.splice(d.blocks.findIndex((b) => b.key === key) + 1, 0, copy);
        });
        setSel(copy.key);
    };

    /** Move a block among the blocks of its region. */
    const move = (key: string, dir: number) => {
        const d0 = docRef.current;
        const block = d0.blocks.find((b) => b.key === key);
        if (!block) {
            return;
        }
        const siblings = d0.blocks.filter((b) => regionOf(d0, b) === regionOf(d0, block));
        const j = siblings.indexOf(block) + dir;
        if (j < 0 || j >= siblings.length) {
            return;
        }
        commit((d) => {
            const a = d.blocks.findIndex((b) => b.key === key);
            const b = d.blocks.findIndex((x) => x.key === siblings[j].key);
            [d.blocks[a], d.blocks[b]] = [d.blocks[b], d.blocks[a]];
        });
    };

    /**
     * Drop a new or moved block before or after a target, or at the end of a region.
     *
     * @param drag What is dragged.
     * @param target Where it lands.
     */
    const drop = (drag: {kind: 'new'; type: string} | {kind: 'move'; key: string},
            target: {key: string; side?: 'before' | 'after'; region?: Region}) => {
        if (drag.kind === 'move' && target.key === drag.key) {
            return;
        }
        const item = drag.kind === 'new' ? make(drag.type) : null;
        let movedKey = '';
        commit((d) => {
            let block: Block;
            if (drag.kind === 'move') {
                const i = d.blocks.findIndex((b) => b.key === drag.key);
                block = d.blocks.splice(i, 1)[0];
                movedKey = block.key;
            } else {
                block = item as Block;
            }
            let index: number;
            let region: Region;
            if (target.key === 'end') {
                region = target.region ?? 'main';
                const inRegion = d.blocks.filter((b) => regionOf(d, b) === region);
                index = inRegion.length ? d.blocks.indexOf(inRegion[inRegion.length - 1]) + 1 : d.blocks.length;
            } else {
                const t = d.blocks.find((b) => b.key === target.key) as Block;
                region = t.region;
                index = d.blocks.indexOf(t) + (target.side === 'after' ? 1 : 0);
            }
            if (d.page.layout === 'sidebars') {
                block.region = region;
            }
            d.blocks.splice(index, 0, block);
        });
        setSel(item ? item.key : movedKey);
    };

    return {doc, sel, dirty, historySize, commit, undo, redo, reset, select, add, remove, duplicate, move, drop,
        setDirty, patchBlock};
}
