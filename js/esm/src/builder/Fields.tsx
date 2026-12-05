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
 * Inspector field groups. Specs come from block_types.php (blocks) and edit.php (page settings).
 *
 * @module     local_retanipage_builder/builder/Fields
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {useId, useRef, useState} from 'react';
import type {FieldGroup, FieldSpec} from './types';

/** How a field change should be recorded. */
export interface SetOptions {
    /** Successive changes to the same field share one undo step (typing, dragging a slider). */
    coalesce?: boolean;
}

export interface FieldsProps {
    groups: FieldGroup[];
    get: (key: string) => any;
    set: (key: string, value: any, options?: SetOptions) => void;
    strings: Record<string, string>;
    /** Extra visibility rule, on top of showif. */
    filter?: (field: FieldSpec) => boolean;
    onAction?: (key: string) => void;
    onUpload?: (key: string, file: File) => Promise<void>;
    getImage?: (key: string) => string;
}

/**
 * Whether a field's showif conditions hold.
 *
 * @param field The field.
 * @param get Value reader.
 * @returns Shown or not.
 */
export const isShown = (field: FieldSpec, get: (key: string) => any): boolean =>
    !field.showif || Object.entries(field.showif).every(([key, want]) => {
        const value = get(key);
        return typeof want === 'boolean' ? !!value === want : String(value) === String(want);
    });

/** Image picker with upload status. */
function ImageField({field, url, strings, onUpload}: {field: FieldSpec; url: string; strings: Record<string, string>;
        onUpload?: FieldsProps['onUpload']}) {
    const input = useRef<HTMLInputElement>(null);
    const [status, setStatus] = useState('');
    const choose = async(file: File | undefined) => {
        if (!file || !onUpload) {
            return;
        }
        setStatus(strings.uploading);
        try {
            await onUpload(field.key, file);
            setStatus('');
        } catch (e) {
            setStatus(`${strings.uploadfailed} ${(e as Error).message}`);
        }
    };
    return (
        <div className="rpb-imagefield">
            {url ? <img src={url} alt="" className="rpb-imagefield-preview" />
                : <span className="rpb-imagefield-empty rpb-muted">{strings.imagemissing}</span>}
            <div className="rpb-imagefield-actions">
                <button type="button" className="rpb-btn rpb-btn-sm" onClick={() => input.current?.click()}>
                    {url ? strings.replaceimage : strings.chooseimage}
                </button>
                <input ref={input} type="file" className="d-none" tabIndex={-1} aria-label={field.label}
                    accept="image/png,image/jpeg,image/gif,image/webp,image/avif"
                    onChange={(e) => {
                        choose(e.target.files?.[0]);
                        e.target.value = '';
                    }} />
            </div>
            <span className="rpb-small rpb-muted" aria-live="polite">{status}</span>
        </div>
    );
}

/** A repeatable list: each item is edited with the field's sub fields. */
function ItemsField({field, props}: {field: FieldSpec; props: FieldsProps}) {
    const {get, set, strings: s} = props;
    const raw = get(field.key);
    const items: Record<string, any>[] = Array.isArray(raw) ? raw : [];
    const [open, setOpen] = useState<number | null>(items.length ? 0 : null);
    const subs = field.fields ?? [];
    const max = field.max ?? 50;
    const write = (next: Record<string, any>[], coalesce = false) => set(field.key, next, {coalesce});
    const move = (i: number, dir: number) => {
        const j = i + dir;
        if (j < 0 || j >= items.length) {
            return;
        }
        const next = [...items];
        [next[i], next[j]] = [next[j], next[i]];
        write(next);
        setOpen(j);
    };
    const add = () => {
        const blank: Record<string, any> = {...(field.blank ?? {})};
        delete blank.key;
        write([...items, blank]);
        setOpen(items.length);
    };
    const remove = (i: number) => {
        write(items.filter((_x, n) => n !== i));
        setOpen(null);
    };
    return (
        <div className="rpb-field rpb-items">
            <div className="rpb-field-head">
                <span className="rpb-field-label">{field.label}</span>
                <span className="rpb-mono rpb-muted rpb-hint">{items.length}/{max}</span>
            </div>
            {items.map((item, i) => {
                const title = String(item[field.itemlabel ?? ''] ?? '').trim() || (s.itemn ?? '#{$a}').replace('{$a}',
                    String(i + 1));
                const sub: FieldsProps = {
                    ...props,
                    get: (key) => item[key],
                    set: (key, value, opts) => write(items.map((it, n) => n === i ? {...it, [key]: value} : it),
                        !!opts?.coalesce),
                    getImage: () => item.imageurl || '',
                    onUpload: (key, file) => props.onUpload ? props.onUpload(`${field.key}.${i}.${key}`, file)
                        : Promise.resolve(),
                };
                return (
                    <div className={`rpb-item ${open === i ? 'is-open' : ''}`} key={item.key || `i${i}`}>
                        <div className="rpb-item-head">
                            <button type="button" className="rpb-item-toggle rpb-ellipsis" aria-expanded={open === i}
                                onClick={() => setOpen(open === i ? null : i)}>
                                <span className="rpb-mono rpb-muted">{String(i + 1).padStart(2, '0')}</span> {title}
                            </button>
                            <button type="button" className="rpb-mini" title={s.moveearlier} aria-label={s.moveearlier}
                                disabled={i === 0} onClick={() => move(i, -1)}>▲</button>
                            <button type="button" className="rpb-mini" title={s.movelater} aria-label={s.movelater}
                                disabled={i === items.length - 1} onClick={() => move(i, 1)}>▼</button>
                            <button type="button" className="rpb-mini rpb-danger" title={s.removeitem}
                                aria-label={`${s.removeitem} ${title}`} onClick={() => remove(i)}>✕</button>
                        </div>
                        {open === i && (
                            <div className="rpb-item-body">
                                {subs.filter((f) => isShown(f, sub.get)).map((f) => <Field key={f.key} field={f} props={sub} />)}
                            </div>
                        )}
                    </div>
                );
            })}
            <button type="button" className="rpb-btn rpb-btn-sm rpb-btn-block" disabled={items.length >= max}
                onClick={add}>+ {field.addlabel ?? s.additem}</button>
        </div>
    );
}

/** One field. */
function Field({field, props}: {field: FieldSpec; props: FieldsProps}) {
    const id = useId();
    const {get, set, strings} = props;
    const value = get(field.key);
    const opts = field.opts ?? [];

    if (field.kind === 'items') {
        return <ItemsField field={field} props={props} />;
    }

    if (field.kind === 'button') {
        return (
            <div className="rpb-field">
                <button type="button" className="rpb-btn rpb-btn-block" onClick={() => props.onAction?.(field.key)}>
                    {field.label}
                </button>
            </div>
        );
    }
    if (field.kind === 'buttons') {
        return (
            <div className="rpb-field rpb-field-buttons">
                {opts.map((o) => (
                    <button key={o.value} type="button" className={`rpb-btn rpb-btn-sm ${o.danger ? 'rpb-danger' : ''}`}
                        onClick={() => props.onAction?.(String(o.value))}>{o.label}</button>
                ))}
            </div>
        );
    }

    let control;
    switch (field.kind) {
        case 'text':
            control = <input id={id} className="rpb-input" value={value ?? ''} maxLength={field.maxlength}
                onChange={(e) => set(field.key, e.target.value, {coalesce: true})} />;
            break;
        case 'area':
            control = <textarea id={id} className={`rpb-input ${field.mono ? 'rpb-mono' : ''}`} rows={field.rows ?? 4}
                value={value ?? ''} maxLength={field.maxlength}
                onChange={(e) => set(field.key, e.target.value, {coalesce: true})} />;
            break;
        case 'seg':
            control = (
                <div className="rpb-seg rpb-seg-fill" role="group" aria-labelledby={id}>
                    {opts.map((o) => (
                        <button key={o.value} type="button" aria-pressed={String(value) === String(o.value)}
                            onClick={() => set(field.key, o.value)}>{o.label}</button>
                    ))}
                </div>
            );
            break;
        case 'toggle':
            control = <button id={id} type="button" className="rpb-switch" role="switch" aria-checked={!!value}
                onClick={() => set(field.key, !value)}><span /></button>;
            break;
        case 'range':
            control = <input id={id} type="range" className="rpb-range" min={field.min} max={field.max} step={field.step ?? 1}
                value={value} onChange={(e) => set(field.key, Number(e.target.value), {coalesce: true})} />;
            break;
        case 'color': {
            const hex = /^#[0-9a-fA-F]{6}$/.test(value || '') ? value : '#111111';
            control = (
                <div className="rpb-colorrow">
                    <input type="color" value={hex} aria-label={field.label}
                        onChange={(e) => set(field.key, e.target.value, {coalesce: true})} />
                    <input id={id} className="rpb-input rpb-mono" value={value ?? ''} placeholder={strings.auto ?? 'Auto'}
                        onChange={(e) => set(field.key, e.target.value, {coalesce: true})} />
                </div>
            );
            break;
        }
        case 'select':
            control = (
                <select id={id} className="rpb-select rpb-select-full" value={String(value ?? '')}
                    onChange={(e) => set(field.key, e.target.value)}>
                    {opts.map((o) => <option key={o.value} value={String(o.value)}>{o.label}</option>)}
                </select>
            );
            break;
        case 'checklist': {
            const chosen = new Set<string>((value ?? []).map(String));
            control = opts.length ? (
                <div className="rpb-checklist" role="group" aria-labelledby={id}>
                    {opts.map((o) => (
                        <label key={o.value} className="rpb-check">
                            <input type="checkbox" checked={chosen.has(String(o.value))} onChange={(e) => {
                                const next = new Set(chosen);
                                if (e.target.checked) {
                                    next.add(String(o.value));
                                } else {
                                    next.delete(String(o.value));
                                }
                                set(field.key, [...next].map(Number));
                            }} />{o.label}
                        </label>
                    ))}
                </div>
            ) : <span className="rpb-muted rpb-small">{field.empty}</span>;
            break;
        }
        case 'image':
            control = <ImageField field={field} url={props.getImage?.(field.key) ?? ''} strings={strings}
                onUpload={props.onUpload} />;
            break;
    }
    const grouped = ['seg', 'checklist', 'image'].includes(field.kind);
    const hint = field.kind === 'range' ? `${value}${field.unit ?? ''}` : (field.hint ?? '');
    return (
        <div className="rpb-field">
            <div className="rpb-field-head">
                {grouped ? <span id={id} className="rpb-field-label">{field.label}</span>
                    : <label htmlFor={id} className="rpb-field-label">{field.label}</label>}
                <span className="rpb-mono rpb-muted rpb-hint">{hint}</span>
            </div>
            {control}
        </div>
    );
}

/**
 * Field groups for the inspector.
 *
 * @param props Groups and value accessors.
 * @returns The groups.
 */
export default function Fields(props: FieldsProps) {
    return (
        <>
            {props.groups.map((group) => {
                const fields = group.fields.filter((f) => isShown(f, props.get) && (!props.filter || props.filter(f)));
                if (!fields.length) {
                    return null;
                }
                return (
                    <div className="rpb-group" key={group.name}>
                        <span className="rpb-eyebrow">{group.name}</span>
                        <div className="rpb-group-fields">
                            {fields.map((f) => <Field key={f.key} field={f} props={props} />)}
                        </div>
                    </div>
                );
            })}
        </>
    );
}
