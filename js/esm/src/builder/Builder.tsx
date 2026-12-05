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
 * The page builder: header, palette/layers/history, canvas and inspector.
 *
 * Mounted by core/react_autoinit from edit.php (html_writer::react_component), with the props built there.
 *
 * @module     local_retanipage_builder/builder/Builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import Pending from '@moodle/lms/core/pending';
import {getRevision, savePage, showError, toast, uploadImage} from './api';
import Canvas from './Canvas';
import type {Drag, DropTarget} from './Canvas';
import Fields from './Fields';
import type {SetOptions} from './Fields';
import LeftPanel, {TypeIcon} from './LeftPanel';
import type {LeftTab} from './LeftPanel';
import useBlockHtml from './useBlockHtml';
import useBuilder, {getBlockValue, keyed, setBlockValue} from './useBuilder';
import type {Block, BlockType, BuilderProps, Device, FieldGroup, SaveAction} from './types';

const LOCK_ICON = 'M5 11h14v10H5zM8 11V7a4 4 0 018 0v4';

/** Clicks on these keep the selected block: the block itself, its settings, and any control. */
const OUTSIDE_IGNORE = [
    '.rpb-ed-cell', '.rpb-inspector', '.modal',
    'a', 'button', 'input', 'select', 'textarea', 'label', 'summary', '[role="button"]', '[role="tab"]',
    '[draggable="true"]', '[contenteditable="true"]',
].join(', ');

const DEVICES: Record<Device, {width: number; icon: string}> = {
    desktop: {width: 0, icon: 'M3 4h18v12H3zM8 20h8M12 16v4'},
    tablet: {width: 768, icon: 'M6 3h12v18H6zM11 18h2'},
    mobile: {width: 390, icon: 'M8 3h8v18H8zM11 18h2'},
};

/** Header icon button. */
function IconButton({label, path, onClick, disabled, pressed}: {label: string; path: string; onClick: () => void;
        disabled?: boolean; pressed?: boolean}) {
    return (
        <button type="button" className="rpb-icon-btn" title={label} aria-label={label} disabled={disabled}
            aria-pressed={pressed} onClick={onClick}>
            <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={path} /></svg>
        </button>
    );
}

/**
 * The builder.
 *
 * @param props Built by edit.php.
 * @returns The app.
 */
export default function Builder(props: BuilderProps) {
    const {strings: s} = props;
    const initial = useMemo(() => ({page: props.page, blocks: props.blocks.map(keyed)}), []);
    const b = useBuilder(initial, props.types);
    const {doc, sel, dirty} = b;
    // Stand-ins for stored blocks whose add-on is not installed, so the canvas, layers and inspector can show them.
    const lockedTypes = doc.blocks.filter((x) => x.locked || !props.types[x.type]).map((x) => x.type).join(',');
    const types = useMemo(() => {
        const all: Record<string, BlockType> = {...props.types};
        for (const type of lockedTypes ? lockedTypes.split(',') : []) {
            all[type] ??= {type, label: s.lockedblock.replace('{$a}', type), description: s.lockedblockhelp,
                source: 'retani', group: '', icon: LOCK_ICON, locked: true, groups: [],
                defaults: {id: 0, type, region: 'main', visible: true, content: {}, style: {w: 12}, customcss: '', art: null}};
        }
        return all;
    }, [props.types, lockedTypes, s]);
    const [device, setDevice] = useState<Device>('desktop');
    const [preview, setPreview] = useState(false);
    const [tab, setTab] = useState<LeftTab>('blocks');
    const [drag, setDrag] = useState<Drag | null>(null);
    const [over, setOver] = useState<DropTarget | null>(null);
    const [saving, setSaving] = useState(false);
    const [haschanges, setHaschanges] = useState(!!props.haschanges);
    const [viewurl, setViewurl] = useState(props.urls.view);
    const [savedAt, setSavedAt] = useState(0);
    const [canvasWidth, setCanvasWidth] = useState(0);
    const frame = useRef<HTMLDivElement>(null);
    const html = useBlockHtml(doc.blocks, doc.page.id, (key, instanceid) => b.patchBlock(key, (block) => {
        block.content.instanceid = instanceid;
    }));
    const selected = preview ? undefined : doc.blocks.find((x) => x.key === sel);

    // Canvas width label follows the frame size.
    useLayoutEffect(() => {
        const el = frame.current;
        if (!el) {
            return undefined;
        }
        const observer = new ResizeObserver(() => setCanvasWidth(Math.round(el.getBoundingClientRect().width)));
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    // ---- Saving -----------------------------------------------------------------------------------------------

    const save = useCallback(async(action: SaveAction) => {
        if (saving) {
            return;
        }
        setSaving(true);
        const pending = new Pending('local_retanipage_builder/save');
        try {
            const result = await savePage(doc.page, doc.blocks, action);
            const isnew = !doc.page.id;
            const selid = sel ? result.idmap[sel] : 0;
            b.reset({page: result.page, blocks: result.blocks.map(keyed)}, selid ? `b${selid}` : null);
            setHaschanges(result.haschanges);
            setViewurl(result.viewurl);
            setSavedAt(Date.now());
            if (isnew) {
                window.history.replaceState(null, '', `${props.urls.edit}?id=${result.page.id}`);
            }
            const messages: Record<SaveAction, string> = {
                draft: s.draftsaved,
                publish: s.publishedto.replace('{$a}', result.viewurl),
                unpublish: s.unpublished,
                archive: s.archivedmsg,
            };
            toast(messages[action]);
        } catch (e) {
            showError(e);
        } finally {
            setSaving(false);
            pending.resolve();
        }
    }, [saving, doc, sel, b, props.urls.edit, s]);

    const restoreRevision = async(id: number) => {
        const pending = new Pending('local_retanipage_builder/restore');
        try {
            const data = await getRevision(id);
            b.commit((d) => {
                d.page = {...d.page, ...data.page, access: {...d.page.access, ...data.access}};
                d.blocks = data.blocks.map(keyed);
            });
            b.select(null);
            toast(s.restored);
        } catch (e) {
            showError(e);
        } finally {
            pending.resolve();
        }
    };

    // ---- Keyboard and leave warning ---------------------------------------------------------------------------

    const keys = useRef({b, save, preview, sel});
    keys.current = {b, save, preview, sel};
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const {b: api, save: doSave, preview: inPreview, sel: current} = keys.current;
            const target = e.target as HTMLElement;
            const typing = ['input', 'textarea', 'select'].includes((target.tagName || '').toLowerCase()) ||
                target.isContentEditable;
            const mod = e.metaKey || e.ctrlKey;
            const modal = !!document.querySelector('.modal.show');
            const key = e.key.toLowerCase();
            if (mod && key === 'z' && !typing) {
                e.preventDefault();
                if (e.shiftKey) {
                    api.redo();
                } else {
                    api.undo();
                }
            } else if (mod && key === 'y' && !typing) {
                e.preventDefault();
                api.redo();
            } else if (mod && key === 's') {
                e.preventDefault();
                doSave('draft');
            } else if ((e.key === 'Delete' || e.key === 'Backspace') && !typing && current && !inPreview && !modal) {
                e.preventDefault();
                api.remove(current);
            } else if (e.key === 'Escape' && !modal) {
                if (inPreview) {
                    setPreview(false);
                } else if (current) {
                    api.select(null);
                }
            }
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, []);

    // A click anywhere else in the builder (empty canvas, page frame, blank parts of the side panel or top bar)
    // shows the page settings again.
    useEffect(() => {
        const onClick = (e: MouseEvent) => {
            const {b: api, preview: inPreview, sel: current} = keys.current;
            const target = e.target as HTMLElement | null;
            if (!current || inPreview || !target?.closest || !target.closest('.rpb-builder')) {
                return;
            }
            if (target.closest(OUTSIDE_IGNORE) || document.querySelector('.modal.show')) {
                return;
            }
            api.select(null);
        };
        document.addEventListener('click', onClick);
        return () => document.removeEventListener('click', onClick);
    }, []);

    useEffect(() => {
        if (!dirty) {
            return undefined;
        }
        const warn = (e: BeforeUnloadEvent) => {
            e.preventDefault();
            e.returnValue = s.leavewarning;
        };
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [dirty, s.leavewarning]);

    // ---- Inspector --------------------------------------------------------------------------------------------

    const setBlockField = (block: Block, key: string, value: unknown, opts: SetOptions = {}) => {
        b.commit((d) => {
            const target = d.blocks.find((x) => x.key === block.key);
            if (target) {
                setBlockValue(target, key, value);
            }
        }, opts.coalesce ? `${block.key}:${key}` : null);
    };

    const resetStyle = (block: Block) => {
        b.commit((d) => {
            const target = d.blocks.find((x) => x.key === block.key);
            if (target) {
                target.style = {w: target.style.w, bg: target.style.bg, pad: target.style.pad};
                target.customcss = '';
            }
        });
    };

    /** A list item addressed by an upload key such as content.slides.2.image. */
    const itemAt = (block: Block, key: string): Record<string, any> | null => {
        const [scope, list, index] = key.split('.');
        const items = scope === 'content' ? block.content[list] : null;
        return Array.isArray(items) && index !== undefined ? items[Number(index)] ?? null : null;
    };

    const upload = async(block: Block, key: string, file: File) => {
        const pending = new Pending('local_retanipage_builder/upload');
        try {
            const item = itemAt(block, key);
            const result = await uploadImage(file, (item ? item.draftitemid : block.content.draftitemid) || 0, props.maxbytes);
            b.commit((d) => {
                const target = d.blocks.find((x) => x.key === block.key);
                if (!target) {
                    return;
                }
                const targetItem = itemAt(target, key);
                if (targetItem) {
                    targetItem.draftitemid = result.draftitemid;
                    targetItem.image = 'file';
                    targetItem.imageurl = result.url;
                } else {
                    target.content.draftitemid = result.draftitemid;
                    target.content.imgsource = 'file';
                    target.content.imageurl = result.url;
                }
            });
        } finally {
            pending.resolve();
        }
    };

    const setPageField = (key: string, value: any, opts: SetOptions = {}) => {
        const [scope, name] = key.split('.');
        b.commit((d) => {
            if (scope === 'access') {
                d.page.access = {...d.page.access, [name]: value};
            } else {
                (d.page as any)[name] = name === 'slug'
                    ? String(value).toLowerCase().replace(/[^a-z0-9-]+/g, '-') : value;
            }
        }, opts.coalesce ? key : null);
    };

    const pageGroups: FieldGroup[] = useMemo(() => {
        const groups = [...props.pagefields];
        if (doc.page.id) {
            const opts = [];
            if (doc.page.status !== 'draft') {
                opts.push({value: 'unpublish', label: s.unpublish});
            }
            if (doc.page.status !== 'archived') {
                opts.push({value: 'archive', label: s.archive, danger: true});
            }
            if (opts.length) {
                groups.push({name: s.statusgroup, fields: [{key: 'status', kind: 'buttons', hint: s.statushelp, opts}]});
            }
        }
        return groups;
    }, [props.pagefields, doc.page.id, doc.page.status, s]);

    const fieldStrings = {uploading: s.uploading, uploadfailed: s.uploadfailed, chooseimage: s.chooseimage,
        replaceimage: s.replaceimage, imagemissing: s.imagemissing, auto: s.auto, additem: s.additem,
        removeitem: s.removeitem, itemn: s.itemn, moveearlier: s.moveearlier, movelater: s.movelater};

    // ---- Status -----------------------------------------------------------------------------------------------

    let statuslabel: string;
    let dot = 'is-grey';
    if (saving) {
        statuslabel = s.saving;
    } else if (dirty) {
        statuslabel = s.unsaved;
        dot = 'is-amber';
    } else if (doc.page.status === 'published') {
        statuslabel = haschanges ? s.publishedchanges : s.published;
        dot = haschanges ? 'is-grey' : 'is-lime';
    } else if (doc.page.status === 'archived') {
        statuslabel = s.archived;
    } else {
        statuslabel = doc.page.id ? s.draftsaved : s.notsaved;
    }

    const endDrag = () => {
        setDrag(null);
        setOver(null);
    };
    const width = DEVICES[device].width;

    return (
        <div className={`rpb-builder ${preview ? 'is-preview' : ''} ${drag ? 'is-dragging' : ''} rpb-device-${device}`}>
            <header className="rpb-topbar">
                <a className="rpb-brand" href={props.urls.pages} title={s.allpages}>
                    <svg className="rpb-brand-back" aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none"
                        stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M15 6l-6 6 6 6" />
                    </svg>
                    <span className="rpb-logo">retani<span className="rpb-logo-dot">.</span></span>
                    <span className="visually-hidden">{s.allpages}</span>
                </a>
                <span className="rpb-topbar-divider" aria-hidden="true" />
                <div className="rpb-topbar-title rpb-min0">
                    <span className="rpb-topbar-label">{s.builderlabel}</span>
                    <span className="rpb-topbar-page rpb-ellipsis">{doc.page.title}</span>
                </div>
                <span className="rpb-status" aria-live="polite"><span className={`rpb-dot ${dot}`} />{statuslabel}</span>
                <span className="rpb-flex" />
                <div className="rpb-seg rpb-devices" role="group" aria-label={s.canvas}>
                    {(Object.keys(DEVICES) as Device[]).map((name) => (
                        <button key={name} type="button" title={s[name]} aria-label={s[name]} aria-pressed={device === name}
                            onClick={() => setDevice(name)}>
                            <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={DEVICES[name].icon} /></svg>
                        </button>
                    ))}
                </div>
                <span className="rpb-canvaswidth" title={s.canvas}>{canvasWidth}px</span>
                <span className="rpb-flex" />
                <div className="rpb-topbar-actions">
                    <div className="rpb-history">
                        <IconButton label={s.undo} path="M9 14L4 9l5-5M4 9h11a5 5 0 010 10h-3" onClick={b.undo}
                            disabled={!b.historySize.undo} />
                        <IconButton label={s.redo} path="M15 14l5-5-5-5M20 9H9a5 5 0 000 10h3" onClick={b.redo}
                            disabled={!b.historySize.redo} />
                    </div>
                    <button type="button" className="rpb-btn rpb-btn-preview" aria-pressed={preview} onClick={() => {
                        setPreview(!preview);
                        b.select(null);
                    }}>
                        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" />
                        </svg>
                        {preview ? s.exitpreview : s.preview}
                    </button>
                    {viewurl && <a className="rpb-btn" href={viewurl} target="_blank" rel="noopener">{s.viewpage}</a>}
                    <button type="button" className="rpb-btn" disabled={saving} onClick={() => save('draft')}>{s.savedraft}</button>
                    <button type="button" className="rpb-btn rpb-btn-primary rpb-btn-publish" disabled={saving}
                        onClick={() => save('publish')}>{s.publish}<span className="rpb-dot is-lime" aria-hidden="true" /></button>
                </div>
            </header>

            <div className="rpb-workspace">
                {!preview && (
                    <LeftPanel tab={tab} setTab={setTab} doc={doc} types={types} sel={sel} strings={s} savedAt={savedAt}
                        groups={props.palettegroups} features={props.features}
                        onAdd={b.add} onDragType={(type) => setDrag({kind: 'new', type})} onDragEnd={endDrag}
                        onSelect={b.select} onMove={b.move} onRestore={restoreRevision} />
                )}

                <main className="rpb-stage" onClick={() => !preview && b.select(null)}>
                    <div ref={frame} className="rpb-frame" style={width ? {width: `${width}px`} : undefined}>
                        <div className="rpb-framenav" aria-hidden="true">
                            <span className="rpb-logo">retani<span className="rpb-logo-dot">.</span></span>
                            <span className="rpb-framenav-links">
                                <span>{s.home}</span><span>{s.dashboard}</span><span>{s.mycourses}</span>
                                <span className="is-current rpb-ellipsis">{doc.page.title}</span>
                            </span>
                            <span className="rpb-flex" />
                            <span className="rpb-avatar">{props.user.initials}</span>
                        </div>
                        <Canvas doc={doc} types={types} sel={sel} preview={preview} strings={s} html={html}
                            drag={drag} over={over} setOver={setOver} onDragStart={setDrag} onDragEnd={endDrag}
                            onDrop={() => {
                                if (drag && over) {
                                    b.drop(drag, over);
                                }
                                endDrag();
                            }}
                            onSelect={b.select} onMove={b.move} onDuplicate={b.duplicate}
                            onDelete={(key) => {
                                b.remove(key);
                                toast(s.blockdeleted);
                            }}
                            templates={props.templates}
                            onUseTemplate={(template) => b.commit((d) => {
                                d.blocks = template.blocks.map(keyed);
                            })} />
                        <div className="rpb-framefoot" aria-hidden="true">
                            <span>© {new Date().getFullYear()} {props.sitename}</span>
                        </div>
                    </div>
                </main>

                {!preview && (
                    <aside className="rpb-inspector">
                        {selected ? (
                            <>
                                <div className="rpb-insp-head">
                                    <TypeIcon type={types[selected.type]} />
                                    <div className="rpb-flex rpb-min0">
                                        <span className="rpb-strongish">{types[selected.type].label}</span>
                                        <span className="rpb-mono rpb-muted rpb-tiny">
                                            block_{selected.type}{selected.id ? ` · #${selected.id}` : ''}
                                        </span>
                                    </div>
                                    <button type="button" className="rpb-icon-btn rpb-icon-btn-plain" title={s.close}
                                        aria-label={s.close} onClick={() => b.select(null)}>
                                        <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none"
                                            stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                                            <path d="M6 6l12 12M18 6L6 18" />
                                        </svg>
                                    </button>
                                </div>
                                <div className="rpb-insp-body" key={selected.key}>
                                    {types[selected.type].locked && (
                                        <p className="rpb-small rpb-muted rpb-locked-help">{s.lockedblockhelp}</p>
                                    )}
                                    <Fields groups={types[selected.type].groups} strings={fieldStrings}
                                        get={(key) => getBlockValue(selected, key)}
                                        set={(key, value, opts) => setBlockField(selected, key, value, opts)}
                                        filter={(f) => !f.pagelayout || f.pagelayout === doc.page.layout}
                                        getImage={(key) => (itemAt(selected, key)?.imageurl ?? selected.content.imageurl) || ''}
                                        onAction={(key) => key === 'resetstyle' && resetStyle(selected)}
                                        onUpload={(key, file) => upload(selected, key, file)} />
                                </div>
                                <div className="rpb-insp-foot">
                                    <button type="button" className="rpb-btn rpb-flex"
                                        onClick={() => b.duplicate(selected.key)}>{s.duplicate}</button>
                                    <button type="button" className="rpb-btn rpb-btn-primary rpb-flex" onClick={() => {
                                        b.remove(selected.key);
                                        toast(s.blockdeleted);
                                    }}>{s.deleteblock}</button>
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="rpb-insp-head">
                                    <TypeIcon type={{icon: 'M6 3h9l4 4v14H6zM14 3v5h5', source: 'retani'}} />
                                    <div className="rpb-flex rpb-min0">
                                        <span className="rpb-strongish">{s.pagesettings}</span>
                                        <span className="rpb-mono rpb-muted rpb-tiny rpb-ellipsis">
                                            {props.urls.pathprefix}{doc.page.slug}
                                        </span>
                                    </div>
                                </div>
                                <div className="rpb-insp-body">
                                    <Fields groups={pageGroups} strings={fieldStrings}
                                        get={(key) => {
                                            const [scope, name] = key.split('.');
                                            return scope === 'access' ? (doc.page.access as any)[name] : (doc.page as any)[name];
                                        }}
                                        set={setPageField}
                                        onAction={(action) => save(action as SaveAction)} />
                                </div>
                            </>
                        )}
                    </aside>
                )}
            </div>
        </div>
    );
}
