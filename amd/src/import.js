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
 * Import dialog: reads a JSON or CSV file in the browser, asks the server for a dry run, then imports.
 *
 * @module     local_retanipage_builder/import
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import Ajax from 'core/ajax';
import ModalSaveCancel from 'core/modal_save_cancel';
import ModalEvents from 'core/modal_events';
import Notification from 'core/notification';
import Templates from 'core/templates';
import {add as addToast} from 'core/toast';
import {getString} from 'core/str';

const MAX_BYTES = 2 * 1024 * 1024;

/**
 * Parse CSV text into rows of cells. Handles quotes, escaped quotes and CRLF.
 *
 * @param {string} text
 * @returns {string[][]}
 */
export const parseCsv = (text) => {
    const rows = [];
    let row = [];
    let cur = '';
    let quoted = false;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (quoted) {
            if (c === '"') {
                if (text[i + 1] === '"') {
                    cur += '"';
                    i++;
                } else {
                    quoted = false;
                }
            } else {
                cur += c;
            }
        } else if (c === '"') {
            quoted = true;
        } else if (c === ',') {
            row.push(cur);
            cur = '';
        } else if (c === '\n' || c === '\r') {
            if (c === '\r' && text[i + 1] === '\n') {
                i++;
            }
            row.push(cur);
            rows.push(row);
            row = [];
            cur = '';
        } else {
            cur += c;
        }
    }
    if (cur || row.length) {
        row.push(cur);
        rows.push(row);
    }
    return rows.filter((r) => r.some((x) => String(x).trim()));
};

/**
 * Turn file text into import rows. Column names are matched loosely (Visible to, visible_to, visibleto...).
 *
 * @param {string} name
 * @param {string} text
 * @returns {object[]}
 */
const toItems = (name, text) => {
    text = text.replace(/^\uFEFF/, '');
    let raw = [];
    if (/\.json$/i.test(name) || /^\s*[[{]/.test(text)) {
        const json = JSON.parse(text);
        raw = Array.isArray(json) ? json : (Array.isArray(json.pages) ? json.pages : []);
    } else {
        const table = parseCsv(text);
        if (table.length) {
            const head = table[0].map((h) => h.trim());
            raw = table.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
        }
    }
    return raw.map((o) => {
        const k = {};
        Object.keys(o || {}).forEach((key) => {
            k[String(key).toLowerCase().replace(/[^a-z]/g, '')] = o[key];
        });
        return {
            title: String(k.title ?? k.name ?? k.pagetitle ?? '').trim(),
            slug: String(k.slug ?? k.url ?? k.path ?? '').trim(),
            status: String(k.status ?? 'draft'),
            visibleto: String(k.visibleto ?? k.visible ?? k.access ?? ''),
            page: typeof o.page === 'object' ? o.page : undefined,
            access: typeof o.access === 'object' ? o.access : undefined,
            blocks: Array.isArray(o.blocks) ? o.blocks : undefined,
        };
    });
};

/**
 * Open the import dialog.
 *
 * @param {string} exporturl
 * @param {string} sesskey
 * @param {Function} onDone
 */
export const openImport = async(exporturl, sesskey, onDone) => {
    const templateurl = new URL(exporturl);
    templateurl.searchParams.set('format', 'template');
    templateurl.searchParams.set('sesskey', sesskey);
    const modal = await ModalSaveCancel.create({
        title: getString('importpages', 'local_retanipage_builder'),
        body: Templates.render('local_retanipage_builder/import_body', {templateurl: templateurl.toString()}),
        buttons: {save: getString('import', 'local_retanipage_builder')},
        removeOnClose: true,
        show: true,
    });
    const state = {items: [], mode: 'skip'};
    const root = await modal.getBodyPromise().then((body) => body[0] || body);
    const q = (sel) => root.querySelector(sel);
    const save = () => modal.getRoot()[0].querySelector('[data-action="save"]');
    save().disabled = true;

    const showError = (message) => {
        q('[data-region="error"]').textContent = message;
        q('[data-region="error"]').classList.toggle('d-none', !message);
    };
    const plan = async() => {
        if (!state.items.length) {
            q('[data-region="plan"]').classList.add('d-none');
            save().disabled = true;
            return;
        }
        try {
            const [result] = await Promise.all(Ajax.call([{methodname: 'local_retanipage_builder_import_pages', args: {
                items: JSON.stringify(state.items), mode: state.mode, dryrun: true,
            }}]));
            q('[data-region="summary"]').textContent = await getString('importsummary', 'local_retanipage_builder', result);
            q('[data-region="plan"]').classList.remove('d-none');
            save().disabled = !result.add;
            save().textContent = result.add
                ? await getString('importn', 'local_retanipage_builder', result.add)
                : await getString('import', 'local_retanipage_builder');
            if (result.truncated) {
                showError(await getString('importlimit', 'local_retanipage_builder', 500));
            }
        } catch (e) {
            Notification.exception(e);
        }
    };
    const read = (file) => {
        if (!file) {
            return;
        }
        q('[data-region="filename"]').textContent = file.name;
        showError('');
        state.items = [];
        if (file.size > MAX_BYTES) {
            getString('importtoolarge', 'local_retanipage_builder').then(showError).catch(Notification.exception);
            plan();
            return;
        }
        const reader = new FileReader();
        reader.onload = async() => {
            try {
                state.items = toItems(file.name, String(reader.result || ''));
            } catch (e) {
                showError(await getString('importinvalid', 'local_retanipage_builder'));
            }
            if (!state.items.some((i) => i.title)) {
                state.items = [];
                showError(await getString('importnopages', 'local_retanipage_builder'));
            }
            plan();
        };
        reader.onerror = async() => showError(await getString('importinvalid', 'local_retanipage_builder'));
        reader.readAsText(file);
    };

    root.addEventListener('click', (e) => {
        const el = e.target.closest('[data-action]');
        if (el?.dataset.action === 'choosefile') {
            q('[data-region="fileinput"]').click();
        } else if (el?.dataset.action === 'mode') {
            state.mode = el.dataset.value;
            root.querySelectorAll('[data-action="mode"]').forEach((b) =>
                b.setAttribute('aria-pressed', String(b.dataset.value === state.mode)));
            plan();
        }
    });
    q('[data-region="fileinput"]').addEventListener('change', (e) => read(e.target.files[0]));
    const zone = q('[data-region="dropzone"]');
    zone.addEventListener('dragover', (e) => {
        e.preventDefault();
        zone.classList.add('is-over');
    });
    zone.addEventListener('dragleave', () => zone.classList.remove('is-over'));
    zone.addEventListener('drop', (e) => {
        e.preventDefault();
        zone.classList.remove('is-over');
        read(e.dataTransfer?.files?.[0]);
    });

    modal.getRoot().on(ModalEvents.save, async(e) => {
        e.preventDefault();
        save().disabled = true;
        try {
            const [result] = await Promise.all(Ajax.call([{methodname: 'local_retanipage_builder_import_pages', args: {
                items: JSON.stringify(state.items), mode: state.mode, dryrun: false,
            }}]));
            modal.destroy();
            addToast(await getString('imported', 'local_retanipage_builder', result.created.length), {type: 'success'});
            onDone();
        } catch (err) {
            save().disabled = false;
            Notification.exception(err);
        }
    });
};
