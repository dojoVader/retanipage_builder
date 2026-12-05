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
 * Page list: search, status filter, list or grid view, paging, duplicate, delete, import and export.
 *
 * @module     local_retanipage_builder/pagelist
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import Ajax from 'core/ajax';
import Notification from 'core/notification';
import Pending from 'core/pending';
import Templates from 'core/templates';
import {add as addToast} from 'core/toast';
import {getString, getStrings} from 'core/str';
import {openImport} from './import';

const VIEW_KEY = 'local_retanipage_builder/view';
const PERPAGE = [8, 16, 24, 48];

/** Page list controller. */
class PageList {
    /**
     * Constructor.
     *
     * @param {HTMLElement} root
     */
    constructor(root) {
        this.root = root;
        this.state = {query: '', status: 'all', page: 0, perpage: 8, view: 'list'};
        try {
            const view = window.localStorage.getItem(VIEW_KEY);
            if (view === 'grid' || view === 'list') {
                this.state.view = view;
            }
        } catch (e) {
            // Storage can be blocked; the default view is fine.
        }
        this.searchTimer = null;
        this.request = 0;
        this.total = 0;
        this.bind();
        this.syncControls();
        this.load();
    }

    /** Reflect state in the toolbar controls. */
    syncControls() {
        this.root.querySelectorAll('[data-action="filter"]').forEach((b) =>
            b.setAttribute('aria-pressed', String(b.dataset.value === this.state.status)));
        this.root.querySelectorAll('[data-action="view"]').forEach((b) =>
            b.setAttribute('aria-pressed', String(b.dataset.value === this.state.view)));
    }

    /** Fetch and render the current page of results. */
    async load() {
        const id = ++this.request;
        const pending = new Pending('local_retanipage_builder/pagelist');
        try {
            const [result] = await Promise.all(Ajax.call([{methodname: 'local_retanipage_builder_get_pages', args: {
                query: this.state.query, status: this.state.status, page: this.state.page, perpage: this.state.perpage,
            }}]));
            if (id !== this.request) {
                pending.resolve();
                return;
            }
            await this.render(result);
        } catch (e) {
            Notification.exception(e);
        }
        pending.resolve();
    }

    /**
     * Render the results.
     *
     * @param {object} result
     */
    async render(result) {
        const s = this.state;
        s.page = result.page;
        this.total = result.total;
        Object.entries(result.counts).forEach(([key, n]) => {
            const el = this.root.querySelector(`[data-count="${key}"]`);
            if (el) {
                el.textContent = n;
            }
        });
        const pages = Math.max(1, Math.ceil(result.total / s.perpage));
        const cur = s.page;
        const nums = [...new Set([0, pages - 1, cur - 1, cur, cur + 1])].filter((n) => n >= 0 && n < pages).sort((a, b) => a - b);
        const pager = [];
        nums.forEach((n, i) => {
            if (i && n - nums[i - 1] > 1) {
                pager.push({isgap: true});
            }
            pager.push({isnum: true, page: n, label: n + 1, current: n === cur});
        });
        const start = cur * s.perpage;
        const rangelabel = result.total
            ? await getString('showingrange', 'local_retanipage_builder', {from: start + 1, to: start + result.rows.length,
                total: result.total})
            : await getString('showingnone', 'local_retanipage_builder');
        // The export menu is only there when the import/export feature is on.
        const scopeEl = this.root.querySelector('[data-region="exportscope"]');
        if (scopeEl) {
            scopeEl.textContent = await getString(s.query || s.status !== 'all' ? 'exportscopefiltered' : 'exportscope',
                'local_retanipage_builder', result.total);
        }
        const {html, js} = await Templates.renderForPromise('local_retanipage_builder/pagelist_results', {
            rows: result.rows,
            islist: s.view === 'list' && result.total > 0,
            isgrid: s.view === 'grid' && result.total > 0,
            isempty: result.total === 0,
            query: s.query,
            rangelabel,
            perpage: PERPAGE.map((value) => ({value, selected: value === s.perpage})),
            pager,
            prev: Math.max(0, cur - 1),
            next: Math.min(pages - 1, cur + 1),
            prevoff: cur <= 0,
            nextoff: cur >= pages - 1,
        });
        Templates.replaceNodeContents(this.root.querySelector('[data-region="results"]'), html, js);
    }

    /** Wire up events. */
    bind() {
        this.root.addEventListener('input', (e) => {
            if (e.target.dataset.action === 'search') {
                clearTimeout(this.searchTimer);
                this.searchTimer = setTimeout(() => {
                    this.state.query = e.target.value.trim();
                    this.state.page = 0;
                    this.load();
                }, 250);
            }
        });
        this.root.addEventListener('change', (e) => {
            if (e.target.dataset.action === 'perpage') {
                this.state.perpage = Number(e.target.value);
                this.state.page = 0;
                this.load();
            }
        });
        this.root.addEventListener('click', (e) => {
            const el = e.target.closest('[data-action]');
            if (!el) {
                return;
            }
            const s = this.state;
            switch (el.dataset.action) {
                case 'filter':
                    s.status = el.dataset.value;
                    s.page = 0;
                    this.syncControls();
                    this.load();
                    break;
                case 'view':
                    s.view = el.dataset.value;
                    try {
                        window.localStorage.setItem(VIEW_KEY, s.view);
                    } catch (err) {
                        // Ignore blocked storage.
                    }
                    this.syncControls();
                    this.load();
                    break;
                case 'goto':
                    s.page = Number(el.dataset.page);
                    this.load();
                    break;
                case 'clearfilters':
                    s.query = '';
                    s.status = 'all';
                    s.page = 0;
                    this.root.querySelector('[data-action="search"]').value = '';
                    this.syncControls();
                    this.load();
                    break;
                case 'duplicate':
                    this.duplicate(Number(el.dataset.id));
                    break;
                case 'delete':
                    this.confirmDelete(Number(el.dataset.id), el.dataset.title, el.dataset.slug);
                    break;
                case 'export':
                    e.preventDefault();
                    this.exportFile(el.dataset.format);
                    break;
                case 'import':
                    openImport(this.root.dataset.exporturl, this.root.dataset.sesskey, () => {
                        s.page = 0;
                        this.load();
                    });
                    break;
            }
        });
    }

    /**
     * Duplicate a page.
     *
     * @param {number} id
     */
    async duplicate(id) {
        try {
            const [result] = await Promise.all(Ajax.call([{methodname: 'local_retanipage_builder_duplicate_page',
                args: {id}}]));
            addToast(await getString('duplicated', 'local_retanipage_builder', result.title), {type: 'success'});
            this.load();
        } catch (e) {
            Notification.exception(e);
        }
    }

    /**
     * Ask, then delete a page.
     *
     * @param {number} id
     * @param {string} title
     * @param {string} slug
     */
    async confirmDelete(id, title, slug) {
        const [heading, body, label] = await getStrings([
            {key: 'deletepagetitle', component: 'local_retanipage_builder'},
            {key: 'deletepagebody', component: 'local_retanipage_builder', param: {title, slug}},
            {key: 'deletepage', component: 'local_retanipage_builder'},
        ]);
        try {
            await Notification.deleteCancelPromise(heading, body, label);
        } catch (e) {
            return;
        }
        try {
            await Promise.all(Ajax.call([{methodname: 'local_retanipage_builder_delete_page', args: {id}}]));
            addToast(await getString('deleted', 'local_retanipage_builder', title), {type: 'success'});
            this.load();
        } catch (e) {
            Notification.exception(e);
        }
    }

    /**
     * Download the current filter as JSON or CSV.
     *
     * @param {string} format
     */
    async exportFile(format) {
        if (!this.total) {
            addToast(await getString('nothingtoexport', 'local_retanipage_builder'), {type: 'warning'});
            return;
        }
        const url = new URL(this.root.dataset.exporturl);
        url.searchParams.set('format', format);
        url.searchParams.set('sesskey', this.root.dataset.sesskey);
        url.searchParams.set('q', this.state.query);
        url.searchParams.set('status', this.state.status);
        window.location.href = url.toString();
    }
}

/**
 * Start the page list.
 *
 * @param {string} selector
 */
export const init = (selector) => {
    const root = document.querySelector(selector);
    if (root) {
        new PageList(root);
    }
};
