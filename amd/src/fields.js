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
 * Inspector fields shared by the page builder and the navigation editor.
 *
 * A field spec is {key, kind, label, hint, opts, min, max, step, unit, rows, showif, mono, empty}.
 * Kinds: text, area, seg, toggle, range, color, select, checklist, image, button.
 *
 * @module     local_retanipage_builder/fields
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/** @type {WeakMap<HTMLElement, object>} Active handlers per container. */
const controllers = new WeakMap();

let uid = 0;

/**
 * Escape text for HTML.
 *
 * @param {*} value
 * @returns {string}
 */
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

/**
 * Whether a field is shown, based on its showif conditions.
 *
 * @param {object} field
 * @param {Function} get
 * @returns {boolean}
 */
export const isShown = (field, get) => {
    if (!field.showif) {
        return true;
    }
    return Object.entries(field.showif).every(([key, want]) => {
        const value = get(key);
        return typeof want === 'boolean' ? !!value === want : String(value) === String(want);
    });
};

/**
 * Hint text of a field, with the current value of ranges.
 *
 * @param {object} field
 * @param {*} value
 * @returns {string}
 */
const hintText = (field, value) => field.kind === 'range' ? `${value}${field.unit || ''}` : (field.hint || '');

/**
 * Render one field.
 *
 * @param {object} field
 * @param {*} value
 * @param {object} options
 * @returns {string}
 */
const renderField = (field, value, options) => {
    const id = `rpb-f-${++uid}`;
    const key = esc(field.key);
    const label = esc(field.label);
    let control = '';
    switch (field.kind) {
        case 'text':
            control = `<input id="${id}" class="rpb-input" data-key="${key}" value="${esc(value)}"
                ${field.maxlength ? `maxlength="${field.maxlength}"` : ''}>`;
            break;
        case 'area':
            control = `<textarea id="${id}" class="rpb-input ${field.mono ? 'rpb-mono' : ''}" data-key="${key}"
                rows="${field.rows || 4}" ${field.maxlength ? `maxlength="${field.maxlength}"` : ''}>${esc(value)}</textarea>`;
            break;
        case 'seg':
            control = `<div class="rpb-seg rpb-seg-fill" role="group" aria-labelledby="${id}">` + field.opts.map((o) =>
                `<button type="button" data-key="${key}" data-value="${esc(o.value)}"
                    aria-pressed="${String(value) === String(o.value)}">${esc(o.label)}</button>`).join('') + '</div>';
            break;
        case 'toggle':
            control = `<button type="button" id="${id}" class="rpb-switch" role="switch" data-key="${key}"
                aria-checked="${!!value}"><span></span></button>`;
            break;
        case 'range':
            control = `<input id="${id}" type="range" class="rpb-range" data-key="${key}" min="${field.min}" max="${field.max}"
                step="${field.step || 1}" value="${esc(value)}">`;
            break;
        case 'color': {
            const hex = /^#[0-9a-fA-F]{6}$/.test(value || '') ? value : '#111111';
            control = `<div class="rpb-colorrow"><input type="color" data-key="${key}" data-color="picker" value="${hex}"
                aria-label="${label}"><input id="${id}" class="rpb-input rpb-mono" data-key="${key}" data-color="text"
                value="${esc(value)}" placeholder="${esc(options.strings?.auto || 'Auto')}"></div>`;
            break;
        }
        case 'select':
            control = `<select id="${id}" class="rpb-select rpb-select-full" data-key="${key}">` + field.opts.map((o) =>
                `<option value="${esc(o.value)}" ${String(value) === String(o.value) ? 'selected' : ''}>${esc(o.label)}</option>`
            ).join('') + '</select>';
            break;
        case 'checklist': {
            const set = new Set((value || []).map(String));
            control = field.opts.length ? `<div class="rpb-checklist" role="group" aria-labelledby="${id}">` +
                field.opts.map((o) => `<label class="rpb-check"><input type="checkbox" data-key="${key}" value="${esc(o.value)}"
                    ${set.has(String(o.value)) ? 'checked' : ''}>${esc(o.label)}</label>`).join('') + '</div>'
                : `<span class="rpb-muted rpb-small">${esc(field.empty || '')}</span>`;
            break;
        }
        case 'image': {
            const image = options.getImage ? options.getImage(field.key) : {};
            const s = options.strings || {};
            control = `<div class="rpb-imagefield">
                ${image.url ? `<img src="${esc(image.url)}" alt="" class="rpb-imagefield-preview">`
                    : `<span class="rpb-imagefield-empty rpb-muted">${esc(s.imagemissing || '')}</span>`}
                <div class="rpb-imagefield-actions">
                    <button type="button" class="rpb-btn rpb-btn-sm" data-key="${key}" data-image="choose">
                        ${esc(image.url ? s.replaceimage : s.chooseimage)}</button>
                    <input type="file" class="d-none" accept="image/png,image/jpeg,image/gif,image/webp,image/avif"
                        data-key="${key}" data-image="input" tabindex="-1" aria-label="${label}">
                </div>
                <span class="rpb-small rpb-muted" data-region="uploadstatus" aria-live="polite"></span>
            </div>`;
            break;
        }
        case 'button':
            return `<div class="rpb-field"><button type="button" class="rpb-btn rpb-btn-block" data-action-key="${key}">
                ${label}</button></div>`;
        case 'buttons':
            return `<div class="rpb-field rpb-field-buttons">` + field.opts.map((o) => `<button type="button"
                class="rpb-btn rpb-btn-sm ${o.danger ? 'rpb-danger' : ''}"
                data-action-key="${esc(o.value)}">${esc(o.label)}</button>`)
                .join('') + '</div>';
    }
    const labelTag = ['seg', 'checklist', 'image'].includes(field.kind) ? 'span' : 'label';
    return `<div class="rpb-field ${field.wide ? 'is-wide' : ''}" data-field="${key}">
        <div class="rpb-field-head"><${labelTag} ${labelTag === 'label' ? `for="${id}"` : `id="${id}"`}
            class="rpb-field-label">${label}</${labelTag}><span class="rpb-mono rpb-muted rpb-hint"
            data-hint="${key}">${esc(hintText(field, value))}</span></div>
        ${control}
    </div>`;
};

/**
 * Render field groups into a container and wire up their events.
 *
 * @param {HTMLElement} container
 * @param {Array} groups [{name, fields}]
 * @param {object} options
 * @param {Function} options.get key => value
 * @param {Function} options.set (key, value, {coalesce, rerender}) called on every change
 * @param {Function} [options.onAction] key => void, for button fields
 * @param {Function} [options.onUpload] (key, File, statusElement) => void
 * @param {Function} [options.getImage] key => {url}
 * @param {object} [options.strings]
 * @param {Function} [options.filter] field => bool, extra visibility rule
 */
export const renderGroups = (container, groups, options) => {
    const fieldsByKey = {};
    const html = groups.map((group) => {
        const fields = group.fields.filter((f) => isShown(f, options.get) && (!options.filter || options.filter(f)));
        if (!fields.length) {
            return '';
        }
        fields.forEach((f) => {
            fieldsByKey[f.key] = f;
        });
        return `<div class="rpb-group ${group.grid ? 'is-grid' : ''}">
            <span class="rpb-eyebrow">${esc(group.name)}</span>
            <div class="rpb-group-fields">${fields.map((f) => renderField(f, options.get(f.key), options)).join('')}</div>
        </div>`;
    }).join('');
    container.innerHTML = html;
    if (!controllers.has(container)) {
        bind(container);
    }
    controllers.set(container, {options, fieldsByKey});
};

/**
 * Delegate events for a container once.
 *
 * @param {HTMLElement} container
 */
const bind = (container) => {
    const ctl = () => controllers.get(container);
    const coerce = (field, raw) => {
        if (field.kind === 'range' || field.numeric) {
            return Number(raw);
        }
        return raw;
    };

    container.addEventListener('input', (e) => {
        const el = e.target.closest('[data-key]');
        if (!el || !ctl()) {
            return;
        }
        const {options, fieldsByKey} = ctl();
        const field = fieldsByKey[el.dataset.key];
        if (!field || !['text', 'area', 'range', 'color'].includes(field.kind)) {
            return;
        }
        let value = el.value;
        if (field.kind === 'color') {
            if (el.dataset.color === 'picker') {
                const text = el.parentElement.querySelector('[data-color="text"]');
                text.value = value;
            } else if (/^#[0-9a-fA-F]{6}$/.test(value)) {
                el.parentElement.querySelector('[data-color="picker"]').value = value;
            }
        }
        value = coerce(field, value);
        const hint = container.querySelector(`[data-hint="${CSS.escape(field.key)}"]`);
        if (hint && field.kind === 'range') {
            hint.textContent = hintText(field, value);
        }
        options.set(field.key, value, {coalesce: true, rerender: false});
    });

    container.addEventListener('change', (e) => {
        const el = e.target.closest('[data-key]');
        if (!el || !ctl()) {
            return;
        }
        const {options, fieldsByKey} = ctl();
        const field = fieldsByKey[el.dataset.key];
        if (!field) {
            return;
        }
        if (field.kind === 'select') {
            const opt = field.opts.find((o) => String(o.value) === el.value);
            const value = opt && typeof opt.value === 'number' ? Number(el.value) : el.value;
            options.set(field.key, value, {rerender: true});
        } else if (field.kind === 'checklist') {
            const values = [...container.querySelectorAll(`input[type=checkbox][data-key="${CSS.escape(field.key)}"]`)]
                .filter((c) => c.checked).map((c) => Number(c.value));
            options.set(field.key, values, {rerender: false});
        } else if (field.kind === 'image' && el.dataset.image === 'input' && el.files.length && options.onUpload) {
            const status = el.closest('.rpb-imagefield').querySelector('[data-region="uploadstatus"]');
            options.onUpload(field.key, el.files[0], status);
            el.value = '';
        }
    });

    container.addEventListener('click', (e) => {
        if (!ctl()) {
            return;
        }
        const {options, fieldsByKey} = ctl();
        const action = e.target.closest('[data-action-key]');
        if (action) {
            options.onAction?.(action.dataset.actionKey);
            return;
        }
        const el = e.target.closest('button[data-key]');
        if (!el) {
            return;
        }
        const field = fieldsByKey[el.dataset.key];
        if (!field) {
            return;
        }
        if (field.kind === 'seg') {
            const opt = field.opts.find((o) => String(o.value) === el.dataset.value);
            const value = opt && typeof opt.value === 'number' ? opt.value : el.dataset.value;
            options.set(field.key, field.numeric ? Number(value) : value, {rerender: true});
        } else if (field.kind === 'toggle') {
            options.set(field.key, el.getAttribute('aria-checked') !== 'true', {rerender: true});
        } else if (field.kind === 'image' && el.dataset.image === 'choose') {
            el.parentElement.querySelector('[data-image="input"]').click();
        }
    });
};
