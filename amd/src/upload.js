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
 * Uploads an image into the user's draft file area through upload.php.
 *
 * @module     local_retanipage_builder/upload
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import Config from 'core/config';

/**
 * Upload one image.
 *
 * @param {File} file
 * @param {number} draftitemid Existing draft area to replace, or 0 for a new one.
 * @param {number} maxbytes 0 for no limit.
 * @returns {Promise<{draftitemid: number, url: string, filename: string}>}
 */
export const uploadImage = async(file, draftitemid = 0, maxbytes = 0) => {
    if (maxbytes > 0 && file.size > maxbytes) {
        throw new Error(`The file is larger than the ${Math.round(maxbytes / 1048576)} MB upload limit.`);
    }
    const body = new FormData();
    body.append('file', file);
    body.append('sesskey', Config.sesskey);
    body.append('draftitemid', String(draftitemid || 0));
    const response = await fetch(`${Config.wwwroot}/local/retanipage_builder/upload.php`, {
        method: 'POST',
        body,
        credentials: 'same-origin',
    });
    let data;
    try {
        data = await response.json();
    } catch (e) {
        throw new Error(`Upload failed (${response.status}).`);
    }
    if (!response.ok || data.error || !data.draftitemid) {
        throw new Error(data.error || data.message || `Upload failed (${response.status}).`);
    }
    return data;
};
