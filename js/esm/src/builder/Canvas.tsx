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
 * The page canvas: a 12 column grid per region, with selection, block tools and drag and drop.
 *
 * @module     local_retanipage_builder/builder/Canvas
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {useEffect} from 'react';
import type {DragEvent, MouseEvent} from 'react';
import {runJs} from './api';
import {regionOf} from './useBuilder';
import type {BlockOutput} from './useBlockHtml';
import type {Block, BlockType, Doc, PageTemplate, Region} from './types';

export type Drag = {kind: 'new'; type: string} | {kind: 'move'; key: string};
export interface DropTarget {
    key: string;
    side?: 'before' | 'after';
    horiz?: boolean;
    region?: Region;
}

const REGIONS: Region[] = ['left', 'main', 'right'];

interface CanvasProps {
    doc: Doc;
    types: Record<string, BlockType>;
    sel: string | null;
    preview: boolean;
    strings: Record<string, string>;
    html: (b: Block) => BlockOutput | undefined;
    drag: Drag | null;
    over: DropTarget | null;
    setOver: (over: DropTarget | null) => void;
    onDragStart: (drag: Drag) => void;
    onDrop: () => void;
    onDragEnd: () => void;
    onSelect: (key: string) => void;
    onMove: (key: string, dir: number) => void;
    onDuplicate: (key: string) => void;
    onDelete: (key: string) => void;
    templates: PageTemplate[];
    onUseTemplate: (template: PageTemplate) => void;
}

/** Small icon button in the block toolbar. */
function Tool({label, path, onClick, lime}: {label: string; path: string; onClick: () => void; lime?: boolean}) {
    return (
        <button type="button" title={label} aria-label={label} onClick={(e) => {
            e.stopPropagation();
            onClick();
        }}>
            <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={lime ? 'is-lime' : undefined}>
                <path d={path} />
            </svg>
        </button>
    );
}

/** Block HTML from the server. Links and forms inside are inert in the builder. */
const stopInteraction = (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest('a, button, input, label, select, textarea')) {
        e.preventDefault();
    }
};

/**
 * Server HTML of a block. A Moodle block's JavaScript runs each time its HTML is put in the page.
 *
 * @param props The output.
 * @returns The content.
 */
function BlockContent({output}: {output: BlockOutput}) {
    useEffect(() => runJs(output.js), [output]);
    return <div className="rpb-ed-content" onClickCapture={stopInteraction} onSubmitCapture={(e) => e.preventDefault()}
        dangerouslySetInnerHTML={{__html: output.html}} />;
}

/**
 * The canvas.
 *
 * @param props Canvas state and callbacks.
 * @returns The regions.
 */
export default function Canvas(props: CanvasProps) {
    const {doc, types, sel, preview, strings: s, drag, over} = props;
    const sidebars = doc.page.layout === 'sidebars';
    const regions: Region[] = sidebars ? REGIONS : ['main'];

    const cellOver = (e: DragEvent<HTMLDivElement>, b: Block) => {
        if (!drag) {
            return;
        }
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = drag.kind === 'new' ? 'copy' : 'move';
        const el = e.currentTarget;
        const r = el.getBoundingClientRect();
        const pw = (el.parentElement as HTMLElement).getBoundingClientRect().width;
        const horiz = r.width < pw * 0.8;
        const first = horiz ? e.clientX < r.left + r.width / 2 : e.clientY < r.top + r.height / 2;
        const side = first ? 'before' : 'after';
        if (!over || over.key !== b.key || over.side !== side || over.horiz !== horiz) {
            props.setOver({key: b.key, side, horiz});
        }
    };
    const endOver = (e: DragEvent, region: Region) => {
        if (!drag) {
            return;
        }
        e.preventDefault();
        if (!over || over.key !== 'end' || over.region !== region) {
            props.setOver({key: 'end', region});
        }
    };
    const dropHere = (e: DragEvent) => {
        if (drag) {
            e.preventDefault();
            e.stopPropagation();
            props.onDrop();
        }
    };

    return (
        <div className={`rpb-canvas ${sidebars ? 'has-sidebars' : ''} ${preview ? '' : 'rpb-editing'}`}>
            {regions.map((region) => {
                const list = doc.blocks.filter((b) => regionOf(doc, b) === region);
                const empty = !doc.blocks.length && region === 'main';
                return (
                    <div key={region} className={`rpb-canvas-region rpb-region-${region}`}
                        onDragOver={(e) => endOver(e, region)} onDrop={dropHere}>
                        {sidebars && <span className="rpb-region-label rpb-eyebrow">{s['region' + region]}</span>}
                        <div className="rpb-grid">
                            {list.map((b) => {
                                const t = types[b.type];
                                const selected = !preview && b.key === sel;
                                const html = props.html(b);
                                const indicator = over && over.key === b.key && !(drag?.kind === 'move' && drag.key === b.key)
                                    ? `drop-${over.side} ${over.horiz ? 'is-horiz' : ''}` : '';
                                const source = drag?.kind === 'move' && drag.key === b.key ? 'is-dragsource' : '';
                                return (
                                    <div key={b.key} data-w={region === 'main' ? b.style.w : 12}
                                        className={`rpb-cell rpb-ed-cell ${selected ? 'is-selected' : ''}
                                            ${b.visible ? '' : 'is-hiddenblock'} ${indicator} ${source}`}
                                        draggable={!preview}
                                        onDragStart={(e) => {
                                            e.dataTransfer.effectAllowed = 'move';
                                            e.dataTransfer.setData('text/plain', b.key);
                                            props.onDragStart({kind: 'move', key: b.key});
                                        }}
                                        onDragEnd={props.onDragEnd}
                                        onDragOver={(e) => cellOver(e, b)}
                                        onDrop={dropHere}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            if (!preview) {
                                                props.onSelect(b.key);
                                            }
                                        }}>
                                        {selected && (
                                            <>
                                                <span className="rpb-cell-label">
                                                    <svg aria-hidden="true" width="9" height="9" viewBox="0 0 24 24"
                                                        fill="currentColor">
                                                        <circle cx="8" cy="6" r="2" /><circle cx="16" cy="6" r="2" />
                                                        <circle cx="8" cy="12" r="2" /><circle cx="16" cy="12" r="2" />
                                                        <circle cx="8" cy="18" r="2" /><circle cx="16" cy="18" r="2" /></svg>
                                                    {t.label}
                                                </span>
                                                <div className="rpb-cell-tools">
                                                    <Tool label={s.moveearlier} path="M6 15l6-6 6 6"
                                                        onClick={() => props.onMove(b.key, -1)} />
                                                    <Tool label={s.movelater} path="M6 9l6 6 6-6"
                                                        onClick={() => props.onMove(b.key, 1)} />
                                                    <Tool label={s.duplicate} path="M8 8h12v12H8zM16 8V4H4v12h4"
                                                        onClick={() => props.onDuplicate(b.key)} />
                                                    <Tool label={s.deleteblock} path="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" lime
                                                        onClick={() => props.onDelete(b.key)} />
                                                </div>
                                            </>
                                        )}
                                        {!b.visible && !preview && <span className="rpb-hiddentag">{s.hiddenblock}</span>}
                                        {html === undefined
                                            ? <div className="rpb-ed-content"><div className="rpb-ed-loading">{t.label}…</div></div>
                                            : <BlockContent output={html} />}
                                    </div>
                                );
                            })}
                            {!preview && (
                                <div className={`rpb-endzone ${empty ? 'is-empty' : ''} ${list.length ? '' : 'is-regionempty'}
                                    ${over?.key === 'end' && over.region === region ? 'is-over' : ''}`}>
                                    <span>+</span>{empty ? s.dropstart : s.dropend}
                                    {empty && props.templates.some((t) => t.blocks.length) && (
                                        <div className="rpb-templates" role="group" aria-label={s.choosetemplate}>
                                            <span className="rpb-eyebrow">{s.choosetemplate}</span>
                                            <div className="rpb-templates-grid">
                                                {props.templates.filter((t) => t.blocks.length).map((t) => (
                                                    <button key={t.key} type="button" className="rpb-template"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            props.onUseTemplate(t);
                                                        }}>
                                                        <strong>{t.name}</strong>
                                                        <span className="rpb-small rpb-muted">{t.description}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
