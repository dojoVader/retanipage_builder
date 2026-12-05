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
 * Server calls used by the page builder.
 *
 * @module     local_retanipage_builder/builder/api
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {fetchOne} from '@moodle/lms/core/ajax';
import {requireAsync} from '@moodle/lms/core/amd';
import config from '@moodle/lms/core/config';
import type {Block, PageData, Revision, SaveAction} from './types';

/** A block as the server expects it. */
export const payload = (b: Block): Record<string, unknown> => {
    const content: Record<string, any> = {...b.content};
    delete content.imageurl;
    for (const [key, value] of Object.entries(content)) {
        if (Array.isArray(value)) {
            content[key] = value.map((item) => {
                if (item && typeof item === 'object') {
                    const {imageurl: _url, ...rest} = item;
                    return rest;
                }
                return item;
            });
        }
    }
    return {id: b.id || 0, clientid: b.key, type: b.type, region: b.region, visible: b.visible, content,
        style: b.style, customcss: b.customcss, art: b.art, locked: !!b.locked};
};

/** Signature of what a block looks like, used as the render cache key. */
export const signature = (b: Block): string => {
    const p = payload(b);
    delete p.clientid;
    return JSON.stringify(p);
};

/** A block rendered by the server. */
export interface Rendered {
    key: string;
    html: string;
    /** JavaScript a Moodle block needs; run after the HTML is in the page. */
    js: string;
    /** Moodle block instance id (0 for Retani blocks). */
    instanceid: number;
}

/** Render blocks with the server renderer. Moodle blocks without an instance get one. */
export const renderBlocks = async(blocks: Block[], pageid: number): Promise<Rendered[]> => {
    const result = await fetchOne<{blocks: Rendered[]}>({
        methodname: 'local_retanipage_builder_render_blocks',
        args: {blocks: JSON.stringify(blocks.map((b) => ({...payload(b), key: b.key}))), pageid},
    });
    return result.blocks;
};

/** Run JavaScript returned with server-rendered HTML (as core/fragment does). */
export const runJs = (js: string): void => {
    if (!js) {
        return;
    }
    requireAsync<{runTemplateJS: (js: string) => void}>('core/templates')
        .then((templates) => templates.runTemplateJS(js))
        .catch((e) => window.console.error(e));
};

export interface SaveResult {
    page: PageData;
    blocks: Omit<Block, 'key'>[];
    idmap: Record<string, number>;
    haschanges: boolean;
    viewurl: string;
}

/** Save the page and its blocks. */
export const savePage = async(page: PageData, blocks: Block[], action: SaveAction): Promise<SaveResult> => {
    const result = await fetchOne<{data: string}>({
        methodname: 'local_retanipage_builder_save_page',
        args: {page: JSON.stringify(page), blocks: JSON.stringify(blocks.map(payload)), action},
    });
    return JSON.parse(result.data);
};

/** List revisions of a page. */
export const getRevisions = async(pageid: number): Promise<Revision[]> => {
    const result = await fetchOne<{revisions: Revision[]}>({
        methodname: 'local_retanipage_builder_get_revisions',
        args: {pageid},
    });
    return result.revisions;
};

/** Get one revision snapshot. */
export const getRevision = async(id: number): Promise<{page: Partial<PageData>; access: Partial<PageData['access']>;
        blocks: Omit<Block, 'key'>[]}> => {
    const result = await fetchOne<{data: string}>({methodname: 'local_retanipage_builder_get_revision', args: {id}});
    return JSON.parse(result.data);
};

/** Upload an image into the user's draft area (see upload.php). */
export const uploadImage = async(file: File, draftitemid: number, maxbytes: number):
        Promise<{draftitemid: number; url: string; filename: string}> => {
    if (maxbytes > 0 && file.size > maxbytes) {
        throw new Error(`The file is larger than the ${Math.round(maxbytes / 1048576)} MB upload limit.`);
    }
    const body = new FormData();
    body.append('file', file);
    body.append('sesskey', config.sesskey);
    body.append('draftitemid', String(draftitemid || 0));
    const response = await fetch(`${config.wwwroot}/local/retanipage_builder/upload.php`, {
        method: 'POST', body, credentials: 'same-origin',
    });
    let data: any;
    try {
        data = await response.json();
    } catch {
        throw new Error(`Upload failed (${response.status}).`);
    }
    if (!response.ok || data.error || !data.draftitemid) {
        throw new Error(data.error || data.message || `Upload failed (${response.status}).`);
    }
    return data;
};

/** Show a Moodle toast. */
export const toast = (message: string, type = 'success'): void => {
    requireAsync<{add: (m: string, o: object) => void}>('core/toast')
        .then((t) => t.add(message, {type}))
        .catch(() => undefined);
};

/** Show a Moodle exception dialog. */
export const showError = (error: unknown): void => {
    requireAsync<{exception: (e: unknown) => void}>('core/notification')
        .then((n) => n.exception(error))
        .catch(() => window.console.error(error));
};
