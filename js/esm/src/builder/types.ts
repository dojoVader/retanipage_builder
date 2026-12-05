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
 * Types shared by the page builder components. They mirror the PHP side (block_types, block_data, page_manager).
 *
 * @module     local_retanipage_builder/builder/types
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

export type Region = 'main' | 'left' | 'right';
export type Device = 'desktop' | 'tablet' | 'mobile';
export type SaveAction = 'draft' | 'publish' | 'unpublish' | 'archive';

export interface Art {
    kind: string;
    color: string;
    seed: number;
}

export interface Block {
    /** Database id, 0 for a block that was never saved. */
    id: number;
    /** Client key: b{id} for saved blocks, n{counter} for new ones. */
    key: string;
    type: string;
    region: Region;
    visible: boolean;
    content: Record<string, any>;
    style: Record<string, any>;
    customcss: string;
    art: Art | null;
    /** The block's add-on is not installed: kept as it is, not editable. */
    locked?: boolean;
}

export interface Access {
    mode: 'everyone' | 'loggedin' | 'restricted';
    roles: number[];
    cohorts: number[];
    guest: boolean;
}

export interface PageData {
    id: number;
    title: string;
    slug: string;
    status: 'draft' | 'published' | 'archived';
    summary: string;
    layout: 'standard' | 'fullwidth' | 'sidebars';
    seotitle: string;
    seodescription: string;
    noindex: boolean;
    customcss: string;
    access: Access;
}

export interface FieldOption {
    value: string | number;
    label: string;
    danger?: boolean;
}

export interface FieldSpec {
    key: string;
    kind: 'text' | 'area' | 'seg' | 'toggle' | 'range' | 'color' | 'select' | 'checklist' | 'image' | 'button' | 'buttons'
        | 'items';
    label?: string;
    hint?: string;
    opts?: FieldOption[];
    min?: number;
    max?: number;
    step?: number;
    unit?: string;
    rows?: number;
    mono?: boolean;
    maxlength?: number;
    empty?: string;
    showif?: Record<string, string | boolean> | null;
    pagelayout?: string;
    /** Sub fields of an items field; their keys are item keys. */
    fields?: FieldSpec[];
    /** Item key shown as the title of a collapsed item. */
    itemlabel?: string;
    addlabel?: string;
    /** Values of a new item. */
    blank?: Record<string, any>;
}

export interface FieldGroup {
    name: string;
    fields: FieldSpec[];
}

export interface BlockType {
    type: string;
    label: string;
    description: string;
    source: 'retani' | 'moodle';
    group: string;
    icon: string;
    /** Stand-in for a stored block whose add-on is not installed. */
    locked?: boolean;
    defaults: Omit<Block, 'key'>;
    groups: FieldGroup[];
}

export interface Revision {
    id: number;
    revision: number;
    title: string;
    note: string;
    author: string;
    time: string;
    live: boolean;
}

export interface PageTemplate {
    key: string;
    name: string;
    description: string;
    blocks: Omit<Block, 'key'>[];
}

export interface PaletteGroup {
    key: string;
    name: string;
}

export interface BuilderProps {
    page: PageData;
    blocks: Omit<Block, 'key'>[];
    starter: Omit<Block, 'key'>[];
    templates: PageTemplate[];
    types: Record<string, BlockType>;
    palettegroups: PaletteGroup[];
    features: Record<string, boolean>;
    pagefields: FieldGroup[];
    haschanges: boolean;
    strings: Record<string, string>;
    urls: {pages: string; view: string; pathprefix: string; upload: string; edit: string};
    maxbytes: number;
    user: {initials: string};
    sitename: string;
}

/** The editable document: what undo and redo step through. */
export interface Doc {
    page: PageData;
    blocks: Block[];
}
