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
 * Left panel of the builder: block palette, layers and revision history.
 *
 * @module     local_retanipage_builder/builder/LeftPanel
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {useEffect, useState} from 'react';
import {getRevisions, showError} from './api';
import {regionOf} from './useBuilder';
import type {BlockType, Doc, PaletteGroup, Region, Revision} from './types';

export type LeftTab = 'blocks' | 'layers' | 'history';

/** Icon tile of a block type. */
export function TypeIcon({type, size = 14}: {type: Pick<BlockType, 'icon' | 'source'>; size?: number}) {
    return (
        <span className={`rpb-tile-icon ${type.source === 'moodle' ? 'is-moodle' : ''}`} aria-hidden="true">
            <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round"><path d={type.icon} /></svg>
        </span>
    );
}

interface LeftPanelProps {
    tab: LeftTab;
    setTab: (tab: LeftTab) => void;
    doc: Doc;
    types: Record<string, BlockType>;
    groups: PaletteGroup[];
    features: Record<string, boolean>;
    sel: string | null;
    strings: Record<string, string>;
    /** Changes whenever the page is saved, so the history reloads. */
    savedAt: number;
    onAdd: (type: string) => void;
    onDragType: (type: string) => void;
    onDragEnd: () => void;
    onSelect: (key: string) => void;
    onMove: (key: string, dir: number) => void;
    onRestore: (id: number) => void;
}

/** Palette of block types. */
function Palette({types, groups: palette, strings: s, onAdd, onDragType, onDragEnd}: LeftPanelProps) {
    const [search, setSearch] = useState('');
    const q = search.trim().toLowerCase();
    const matches = (t: BlockType) => !t.locked &&
        (!q || t.label.toLowerCase().includes(q) || t.description.toLowerCase().includes(q));
    const groups = palette.map(({key, name}) => ({
        name, items: Object.values(types).filter((t) => t.group === key && matches(t)),
    })).filter((g) => g.items.length);
    return (
        <>
            <label className="rpb-search rpb-search-block">
                <span className="sr-only">{s.searchblocks}</span>
                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                    strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
                <input type="search" value={search} placeholder={s.searchblocks} onChange={(e) => setSearch(e.target.value)} />
            </label>
            <div className="rpb-palette-scroll">
                {groups.map((g) => (
                    <div className="rpb-palette-group" key={g.name}>
                        <span className="rpb-eyebrow">{g.name}</span>
                        <div className="rpb-palette">
                            {g.items.map((t) => (
                                <button key={t.type} type="button" className="rpb-tile" draggable title={t.description}
                                    onClick={() => onAdd(t.type)} onDragEnd={onDragEnd}
                                    onDragStart={(e) => {
                                        e.dataTransfer.effectAllowed = 'copy';
                                        e.dataTransfer.setData('text/plain', t.type);
                                        onDragType(t.type);
                                    }}>
                                    <TypeIcon type={t} /><span>{t.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                ))}
                {!groups.length && <span className="rpb-small rpb-muted">{s.noblocksmatch}</span>}
            </div>
            <div className="rpb-palette-help rpb-small rpb-muted">{s.palettehelp}</div>
        </>
    );
}

/** Blocks in page order, per region. */
function Layers({doc, types, sel, strings: s, onSelect, onMove}: LeftPanelProps) {
    if (!doc.blocks.length) {
        return <span className="rpb-small rpb-muted rpb-pad">{s.nolayers}</span>;
    }
    const regions: Region[] = doc.page.layout === 'sidebars' ? ['left', 'main', 'right'] : ['main'];
    return (
        <div className="rpb-layers">
            {regions.map((region) => (
                <div key={region}>
                    {regions.length > 1 && <span className="rpb-eyebrow">{s['region' + region]}</span>}
                    {doc.blocks.filter((b) => regionOf(doc, b) === region).map((b, i) => (
                        <div key={b.key} role="button" tabIndex={0}
                            className={`rpb-layer ${b.key === sel ? 'is-selected' : ''} ${b.visible ? '' : 'is-hidden'}`}
                            onClick={() => onSelect(b.key)}
                            onKeyDown={(e) => {
                                if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) {
                                    e.preventDefault();
                                    onSelect(b.key);
                                }
                            }}>
                            <span className="rpb-mono rpb-muted rpb-layer-n">{String(i + 1).padStart(2, '0')}</span>
                            <TypeIcon type={types[b.type]} size={12} />
                            <span className="rpb-ellipsis rpb-flex">{types[b.type].label}</span>
                            <span className="rpb-mono rpb-muted rpb-small">{b.style.w}/12</span>
                            <button type="button" className="rpb-mini" title={s.moveearlier} aria-label={s.moveearlier}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onMove(b.key, -1);
                                }}>▲</button>
                            <button type="button" className="rpb-mini" title={s.movelater} aria-label={s.movelater}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onMove(b.key, 1);
                                }}>▼</button>
                        </div>
                    ))}
                </div>
            ))}
        </div>
    );
}

/** Saved revisions with restore. */
function History({doc, strings: s, savedAt, onRestore}: LeftPanelProps) {
    const [revisions, setRevisions] = useState<Revision[] | null>(null);
    useEffect(() => {
        let live = true;
        setRevisions(null);
        getRevisions(doc.page.id).then((list) => live && setRevisions(list)).catch((e) => {
            showError(e);
            if (live) {
                setRevisions([]);
            }
        });
        return () => {
            live = false;
        };
    }, [doc.page.id, savedAt]);
    if (revisions === null) {
        return <span className="rpb-small rpb-muted rpb-pad">{s.loading}</span>;
    }
    if (!revisions.length) {
        return <span className="rpb-small rpb-muted rpb-pad">{s.norevisions}</span>;
    }
    return (
        <div className="rpb-revisions">
            {revisions.map((r) => (
                <div className="rpb-revision" key={r.id}>
                    <div className="rpb-flex rpb-min0">
                        <span className="rpb-strongish">#{r.revision} · {r.note}{r.live && (
                            <> <span className="rpb-badge is-published"><span className="rpb-badge-dot" />{s.live}</span></>
                        )}</span>
                        <span className="rpb-small rpb-muted rpb-ellipsis">{r.time}{r.author ? ` · ${r.author}` : ''}</span>
                    </div>
                    <button type="button" className="rpb-btn rpb-btn-sm" onClick={() => onRestore(r.id)}>
                        {s.restorerevision}
                    </button>
                </div>
            ))}
        </div>
    );
}

/**
 * The left panel.
 *
 * @param props Panel state and callbacks.
 * @returns The panel.
 */
export default function LeftPanel(props: LeftPanelProps) {
    const {tab, setTab, doc, strings: s} = props;
    const tabs: [LeftTab, string][] = [['blocks', s.blocks], ['layers', `${s.layers} · ${doc.blocks.length}`]];
    if (doc.page.id && props.features.revisions) {
        tabs.push(['history', s.history]);
    }
    return (
        <aside className="rpb-left">
            <div className="rpb-seg rpb-lefttabs" role="tablist">
                {tabs.map(([key, label]) => (
                    <button key={key} type="button" role="tab" aria-selected={tab === key} aria-pressed={tab === key}
                        onClick={() => setTab(key)}>{label}</button>
                ))}
            </div>
            <div className="rpb-leftbody">
                {tab === 'blocks' && <Palette {...props} />}
                {tab === 'layers' && <Layers {...props} />}
                {tab === 'history' && doc.page.id > 0 && props.features.revisions && <History {...props} />}
            </div>
        </aside>
    );
}
