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
 * Navigation editor: menu tree (top items, mega menu columns, links) with item and mega menu settings.
 *
 * @module     local_retanipage_builder/navigation
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import Ajax from 'core/ajax';
import Notification from 'core/notification';
import Pending from 'core/pending';
import {add as addToast} from 'core/toast';
import {getStrings} from 'core/str';
import {esc, renderGroups} from './fields';
import {uploadImage} from './upload';

const KEYS = ['newitem', 'itemlabel', 'linkto', 'linkpage', 'linkurl', 'linknone', 'page', 'url', 'opennewtab', 'visible',
    'description', 'thumbnail', 'thumbenabled', 'artkind', 'artcolor', 'artseed', 'megamenu', 'megaenabled', 'megacols',
    'megaheading', 'megadescription', 'megafooterlabel', 'megafooterpage', 'megafooterurl', 'megaimage', 'imgenabled',
    'imgposition', 'imgratio', 'imgfit', 'imgsource', 'imgabstract', 'imgfile', 'image', 'imgalt', 'capheading', 'captext',
    'ctalabel', 'ctapage', 'ctaurl', 'menusettings', 'menuname', 'menuhandle', 'menulocation', 'menuenabled', 'maxdepth',
    'location_header', 'location_footer', 'location_sidebar', 'left', 'right', 'nopage', 'deleteitem', 'menusaved',
    'newmenu', 'emptytree', 'selectitem', 'level0', 'level1', 'level2', 'unsavedmenu', 'chooseimage', 'replaceimage',
    'imagemissing', 'uploading', 'uploadfailed', 'itemsettings', 'hidden', 'discard'];
const ARTKINDS = ['Orbit', 'Grid', 'Waves', 'Blocks'];
const ARTCOLORS = ['Lime', 'Ink', 'Sand'];
const MAX_LEVEL = 2;

let counter = 0;
const newKey = () => `n${++counter}`;

/**
 * Give every node a client key.
 *
 * @param {object[]} nodes
 * @returns {object[]}
 */
const keyTree = (nodes) => nodes.map((n) => ({...n, key: n.id ? `i${n.id}` : newKey(), children: keyTree(n.children || [])}));

/** Navigation editor controller. */
class Navigation {
    /**
     * Constructor.
     *
     * @param {HTMLElement} root
     * @param {object} str
     * @param {object} features Optional features: megamenu, multimenu.
     */
    constructor(root, str, features) {
        this.root = root;
        this.str = str;
        this.features = features || {};
        this.sel = null;
        this.dirty = false;
        this.q = (s) => root.querySelector(s);
        this.bind();
        this.load('main');
    }

    /**
     * Load a menu.
     *
     * @param {string} handle
     */
    async load(handle) {
        const pending = new Pending('local_retanipage_builder/navload');
        try {
            const [result] = await Promise.all(Ajax.call([{methodname: 'local_retanipage_builder_get_menu', args: {handle}}]));
            this.apply(JSON.parse(result.data));
        } catch (e) {
            Notification.exception(e);
        }
        pending.resolve();
    }

    /**
     * Use server data.
     *
     * @param {object} data
     */
    apply(data) {
        this.menu = data.menu;
        this.menus = data.menus;
        if (data.pages) {
            this.pages = data.pages;
        }
        this.tree = keyTree(data.tree);
        this.saved = JSON.stringify({menu: this.menu, tree: this.tree});
        this.sel = this.sel && this.find(this.sel) ? this.sel : null;
        this.setDirty(false);
        this.render();
    }

    /**
     * Find a node with its parent list and depth.
     *
     * @param {string} key
     * @param {object[]} list
     * @param {number} depth
     * @param {object|null} parent
     * @returns {{node: object, list: object[], depth: number, parent: object|null}|null}
     */
    find(key, list = this.tree, depth = 0, parent = null) {
        for (const node of list) {
            if (node.key === key) {
                return {node, list, depth, parent};
            }
            const hit = this.find(key, node.children, depth + 1, node);
            if (hit) {
                return hit;
            }
        }
        return null;
    }

    /**
     * Height of a subtree (0 for a leaf).
     *
     * @param {object} node
     * @returns {number}
     */
    height(node) {
        return node.children.length ? 1 + Math.max(...node.children.map((c) => this.height(c))) : 0;
    }

    /**
     * Mark changed.
     *
     * @param {boolean} dirty
     */
    setDirty(dirty) {
        this.dirty = dirty;
        this.q('[data-region="savedot"]').className = `rpb-dot ${dirty ? 'is-amber' : 'd-none'}`;
    }

    /** Record a change. */
    changed() {
        this.setDirty(JSON.stringify({menu: this.menu, tree: this.tree}) !== this.saved);
    }

    /**
     * A blank node.
     *
     * @returns {object}
     */
    blank() {
        return {id: 0, key: newKey(), label: this.str.newitem, linktype: 'none', pageid: 0, url: '', newtab: false,
            visible: true, description: '', thumbenabled: false, thumbart: 'Orbit', thumbcolor: 'Lime', thumbseed: 1,
            mega: null, children: []};
    }

    // Rendering ------------------------------------------------------------------------------------------------

    /** Render tree and settings. */
    render() {
        const select = this.q('[data-action="switchmenu"]');
        const current = this.menu.handle;
        select.innerHTML = this.menus.map((m) => `<option value="${esc(m.handle)}" ${m.handle === current ? 'selected' : ''}>
            ${esc(m.name)}</option>`).join('') +
            (this.features.multimenu ? `<option value="__new">${esc(this.str.newmenu)}</option>` : '');
        this.renderTree();
        this.renderSettings();
    }

    /** Render the tree. */
    renderTree() {
        const s = this.str;
        const rows = (list, depth) => list.map((n) => `<div role="treeitem" aria-level="${depth + 1}"
                aria-selected="${n.key === this.sel}" tabindex="0" data-action="selectitem" data-key="${n.key}"
                class="rpb-tree-row ${n.key === this.sel ? 'is-selected' : ''} ${n.visible ? '' : 'is-hidden'}"
                style="--rpb-depth:${depth}">
                <span class="rpb-tree-level rpb-mono rpb-tiny">${esc(s['level' + depth])}</span>
                <span class="rpb-ellipsis rpb-flex">${esc(n.label)}</span>
                ${n.mega?.enabled ? `<span class="rpb-badge">${esc(s.megamenu)}</span>` : ''}
                ${n.visible ? '' : `<span class="rpb-badge">${esc(s.hidden)}</span>`}
            </div>${n.children.length ? rows(n.children, depth + 1) : ''}`).join('');
        this.q('[data-region="tree"]').innerHTML = this.tree.length ? rows(this.tree, 0)
            : `<p class="rpb-muted rpb-small rpb-pad">${esc(s.emptytree)}</p>`;
        const hit = this.sel ? this.find(this.sel) : null;
        const set = (action, disabled) => {
            this.q(`[data-action="${action}"]`).disabled = disabled;
        };
        set('addchild', !hit || hit.depth >= MAX_LEVEL);
        set('moveup', !hit || hit.list.indexOf(hit.node) === 0);
        set('movedown', !hit || hit.list.indexOf(hit.node) === hit.list.length - 1);
        set('indent', !hit || hit.list.indexOf(hit.node) === 0 || hit.depth + 1 + this.height(hit.node) > MAX_LEVEL);
        set('outdent', !hit || hit.depth === 0);
    }

    /**
     * Page select options.
     *
     * @returns {object[]}
     */
    pageOpts() {
        return [{value: 0, label: this.str.nopage}, ...this.pages.map((p) => ({value: p.id, label: p.title}))];
    }

    /**
     * Groups for the selected item.
     *
     * @param {object} node
     * @param {number} depth
     * @returns {object[]}
     */
    itemGroups(node, depth) {
        const s = this.str;
        const seg = (list, prefix = '') => list.map((v) => ({value: v, label: prefix ? s[prefix + v] : v}));
        const groups = [{name: s.itemsettings, fields: [
            {key: 'label', kind: 'text', label: s.itemlabel, maxlength: 255},
            {key: 'linktype', kind: 'seg', label: s.linkto, opts: [{value: 'page', label: s.linkpage},
                {value: 'url', label: s.linkurl}, {value: 'none', label: s.linknone}]},
            {key: 'pageid', kind: 'select', label: s.page, opts: this.pageOpts(), showif: {linktype: 'page'}},
            {key: 'url', kind: 'text', label: s.url, showif: {linktype: 'url'}},
            {key: 'newtab', kind: 'toggle', label: s.opennewtab, showif: {linktype: 'url'}},
            {key: 'visible', kind: 'toggle', label: s.visible},
            {key: 'description', kind: 'area', rows: 2, label: s.description},
        ]}];
        if (depth > 0) {
            groups.push({name: s.thumbnail, fields: [
                {key: 'thumbenabled', kind: 'toggle', label: s.thumbenabled},
                {key: 'thumbart', kind: 'seg', label: s.artkind, opts: seg(ARTKINDS), showif: {thumbenabled: true}},
                {key: 'thumbcolor', kind: 'seg', label: s.artcolor, opts: seg(ARTCOLORS), showif: {thumbenabled: true}},
                {key: 'thumbseed', kind: 'range', min: 1, max: 60, label: s.artseed, showif: {thumbenabled: true}},
            ]});
        } else if (this.features.megamenu) {
            const on = {'mega.enabled': true};
            const img = {'mega.enabled': true, 'mega.imgenabled': true};
            const art = {...img, 'mega.imgsource': 'abstract'};
            groups.push({name: s.megamenu, fields: [
                {key: 'mega.enabled', kind: 'toggle', label: s.megaenabled},
                {key: 'mega.cols', kind: 'seg', label: s.megacols, opts: seg([2, 3, 4]), showif: on},
                {key: 'mega.heading', kind: 'text', label: s.megaheading, showif: on},
                {key: 'mega.description', kind: 'area', rows: 2, label: s.megadescription, showif: on},
                {key: 'mega.footerlabel', kind: 'text', label: s.megafooterlabel, showif: on},
                {key: 'mega.footerpageid', kind: 'select', label: s.megafooterpage, opts: this.pageOpts(), showif: on},
                {key: 'mega.footerurl', kind: 'text', label: s.megafooterurl, showif: {...on, 'mega.footerpageid': '0'}},
            ]}, {name: s.megaimage, fields: [
                {key: 'mega.imgenabled', kind: 'toggle', label: s.imgenabled, showif: on},
                {key: 'mega.imgposition', kind: 'seg', label: s.imgposition, showif: img,
                    opts: [{value: 'left', label: s.left}, {value: 'right', label: s.right}]},
                {key: 'mega.imgratio', kind: 'seg', label: s.imgratio, opts: seg(['1:1', '4:5', '3:4', '16:9']), showif: img},
                {key: 'mega.imgfit', kind: 'seg', label: s.imgfit, opts: seg(['cover', 'contain']), showif: img},
                {key: 'mega.imgsource', kind: 'seg', label: s.imgsource, showif: img,
                    opts: [{value: 'abstract', label: s.imgabstract}, {value: 'file', label: s.imgfile}]},
                {key: 'mega.image', kind: 'image', label: s.image,
                    showif: {...img, 'mega.imgsource': 'file'}},
                {key: 'mega.artkind', kind: 'seg', label: s.artkind, opts: seg(ARTKINDS), showif: art},
                {key: 'mega.artcolor', kind: 'seg', label: s.artcolor, opts: seg(ARTCOLORS), showif: art},
                {key: 'mega.artseed', kind: 'range', min: 1, max: 60, label: s.artseed, showif: art},
                {key: 'mega.imgalt', kind: 'text', label: s.imgalt, showif: img},
                {key: 'mega.capheading', kind: 'text', label: s.capheading, showif: img},
                {key: 'mega.captext', kind: 'area', rows: 2, label: s.captext, showif: img},
                {key: 'mega.ctalabel', kind: 'text', label: s.ctalabel, showif: img},
                {key: 'mega.ctapageid', kind: 'select', label: s.ctapage, opts: this.pageOpts(), showif: img},
                {key: 'mega.ctaurl', kind: 'text', label: s.ctaurl, showif: {...img, 'mega.ctapageid': '0'}},
            ]});
        }
        groups.push({name: '', fields: [{key: 'deleteitem', kind: 'button', label: s.deleteitem}]});
        return groups;
    }

    /** Render the settings panel: item settings or menu settings. */
    renderSettings() {
        const s = this.str;
        const panel = this.q('[data-region="settings"]');
        const hit = this.sel ? this.find(this.sel) : null;
        const strings = {chooseimage: s.chooseimage, replaceimage: s.replaceimage, imagemissing: s.imagemissing,
            uploading: s.uploading, uploadfailed: s.uploadfailed};
        panel.innerHTML = '';
        if (!hit) {
            const loc = (v) => ({value: v, label: s['location_' + v]});
            renderGroups(panel, [{name: s.menusettings, fields: [
                {key: 'name', kind: 'text', label: s.menuname, maxlength: 255},
                {key: 'handle', kind: 'text', label: s.menuhandle, maxlength: 60},
                {key: 'location', kind: 'seg', label: s.menulocation, opts: ['header', 'footer', 'sidebar'].map(loc)},
                {key: 'enabled', kind: 'toggle', label: s.menuenabled},
                {key: 'maxdepth', kind: 'seg', label: s.maxdepth, opts: [{value: 1, label: '1'}, {value: 2, label: '2'},
                    {value: 3, label: '3'}]},
            ]}], {
                strings,
                get: (key) => this.menu[key],
                set: (key, value) => {
                    this.menu[key] = value;
                    this.changed();
                },
            });
            return;
        }
        const node = hit.node;
        const get = (key) => {
            if (key.startsWith('mega.')) {
                const name = key.slice(5);
                return node.mega ? node.mega[name] : (name === 'enabled' ? false : '');
            }
            return node[key];
        };
        renderGroups(panel, this.itemGroups(node, hit.depth), {
            strings,
            get,
            getImage: () => ({url: node.mega?.imageurl || ''}),
            set: (key, value, opts = {}) => {
                if (key.endsWith('pageid')) {
                    value = Number(value);
                }
                if (key.startsWith('mega.')) {
                    node.mega = {...(node.mega || {}), [key.slice(5)]: value};
                } else {
                    node[key] = value;
                }
                this.changed();
                if (['label', 'visible', 'mega.enabled'].includes(key)) {
                    this.renderTree();
                }
                if (opts.rerender) {
                    this.renderSettings();
                }
            },
            onAction: (key) => key === 'deleteitem' && this.remove(node.key),
            onUpload: async(key, file, status) => {
                status.textContent = s.uploading;
                try {
                    const result = await uploadImage(file, node.mega?.draftitemid || 0, 0);
                    node.mega = {...(node.mega || {}), draftitemid: result.draftitemid, imageurl: result.url, imgsource: 'file'};
                    this.changed();
                    this.renderSettings();
                } catch (e) {
                    status.textContent = `${s.uploadfailed} ${e.message}`;
                }
            },
        });
    }

    // Operations -----------------------------------------------------------------------------------------------

    /**
     * Select an item.
     *
     * @param {string|null} key
     */
    select(key) {
        this.sel = key;
        this.renderTree();
        this.renderSettings();
    }

    /**
     * Remove an item and its children.
     *
     * @param {string} key
     */
    remove(key) {
        const hit = this.find(key);
        if (hit) {
            hit.list.splice(hit.list.indexOf(hit.node), 1);
            this.sel = null;
            this.changed();
            this.render();
        }
    }

    /**
     * Tree action.
     *
     * @param {string} action
     */
    treeAction(action) {
        const hit = this.sel ? this.find(this.sel) : null;
        if (action === 'addtop') {
            const node = this.blank();
            this.tree.push(node);
            this.sel = node.key;
        } else if (!hit) {
            return;
        } else {
            const {node, list, parent} = hit;
            const i = list.indexOf(node);
            if (action === 'addchild' && hit.depth < MAX_LEVEL) {
                const child = this.blank();
                node.children.push(child);
                this.sel = child.key;
            } else if (action === 'moveup' && i > 0) {
                [list[i - 1], list[i]] = [list[i], list[i - 1]];
            } else if (action === 'movedown' && i < list.length - 1) {
                [list[i + 1], list[i]] = [list[i], list[i + 1]];
            } else if (action === 'indent' && i > 0 && hit.depth + 1 + this.height(node) <= MAX_LEVEL) {
                list.splice(i, 1);
                list[i - 1].children.push(node);
            } else if (action === 'outdent' && parent) {
                const up = this.find(parent.key);
                list.splice(i, 1);
                up.list.splice(up.list.indexOf(parent) + 1, 0, node);
            } else {
                return;
            }
        }
        this.changed();
        this.render();
    }

    /** Save the menu. */
    async save() {
        const pending = new Pending('local_retanipage_builder/navsave');
        try {
            const [result] = await Promise.all(Ajax.call([{methodname: 'local_retanipage_builder_save_menu', args: {
                menu: JSON.stringify(this.menu), tree: JSON.stringify(this.tree),
            }}]));
            const selid = this.sel ? this.find(this.sel)?.node : null;
            this.sel = null;
            this.apply(JSON.parse(result.data));
            if (selid?.id) {
                this.sel = `i${selid.id}`;
                this.render();
            }
            addToast(this.str.menusaved, {type: 'success'});
        } catch (e) {
            Notification.exception(e);
        }
        pending.resolve();
    }

    /** Wire up events. */
    bind() {
        this.root.addEventListener('click', (e) => {
            const el = e.target.closest('[data-action]');
            if (!el || this.q('[data-region="settings"]').contains(el)) {
                return;
            }
            const action = el.dataset.action;
            if (action === 'selectitem') {
                this.select(el.dataset.key);
            } else if (action === 'save') {
                this.save();
            } else if (action === 'reset') {
                const data = JSON.parse(this.saved);
                this.menu = data.menu;
                this.tree = data.tree;
                this.sel = null;
                this.setDirty(false);
                this.render();
            } else if (['addtop', 'addchild', 'moveup', 'movedown', 'indent', 'outdent'].includes(action)) {
                this.treeAction(action);
            }
        });
        this.q('[data-region="tree"]').addEventListener('keydown', (e) => {
            const row = e.target.closest('[data-key]');
            if (row && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                this.select(row.dataset.key);
            }
        });
        this.q('[data-action="switchmenu"]').addEventListener('change', async(e) => {
            const value = e.target.value;
            if (this.dirty) {
                try {
                    await Notification.saveCancelPromise(this.str.menusettings, this.str.unsavedmenu, this.str.discard);
                } catch (err) {
                    e.target.value = this.menu.handle || '__new';
                    return;
                }
            }
            this.sel = null;
            if (value === '__new') {
                this.menu = {id: 0, name: this.str.newmenu, handle: '', location: 'header', enabled: true, maxdepth: 3};
                this.tree = [];
                this.saved = '';
                this.setDirty(true);
                this.render();
            } else {
                this.load(value);
            }
        });
        window.addEventListener('beforeunload', (e) => {
            if (this.dirty) {
                e.preventDefault();
                e.returnValue = this.str.unsavedmenu;
            }
        });
    }
}

/**
 * Start the navigation editor.
 *
 * @param {string} selector
 * @param {object} features Optional features: megamenu, multimenu.
 */
export const init = async(selector, features = {}) => {
    const root = document.querySelector(selector);
    if (!root) {
        return;
    }
    const values = await getStrings(KEYS.map((key) => ({key: `nav_${key}`, component: 'local_retanipage_builder'})));
    new Navigation(root, Object.fromEntries(KEYS.map((key, i) => [key, values[i]])), features);
};
