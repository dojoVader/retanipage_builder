var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * Server calls used by the page builder.
 *
 * @module     local_retanipage_builder/builder/api
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { fetchOne } from "@moodle/lms/core/ajax";
import { requireAsync } from "@moodle/lms/core/amd";
import config from "@moodle/lms/core/config";
const payload = /* @__PURE__ */ __name((b) => {
  const content = { ...b.content };
  delete content.imageurl;
  for (const [key, value] of Object.entries(content)) {
    if (Array.isArray(value)) {
      content[key] = value.map((item) => {
        if (item && typeof item === "object") {
          const { imageurl: _url, ...rest } = item;
          return rest;
        }
        return item;
      });
    }
  }
  return {
    id: b.id || 0,
    clientid: b.key,
    type: b.type,
    region: b.region,
    visible: b.visible,
    content,
    style: b.style,
    customcss: b.customcss,
    art: b.art,
    locked: !!b.locked
  };
}, "payload");
const signature = /* @__PURE__ */ __name((b) => {
  const p = payload(b);
  delete p.clientid;
  return JSON.stringify(p);
}, "signature");
const renderBlocks = /* @__PURE__ */ __name(async (blocks, pageid) => {
  const result = await fetchOne({
    methodname: "local_retanipage_builder_render_blocks",
    args: { blocks: JSON.stringify(blocks.map((b) => ({ ...payload(b), key: b.key }))), pageid }
  });
  return result.blocks;
}, "renderBlocks");
const runJs = /* @__PURE__ */ __name((js) => {
  if (!js) {
    return;
  }
  requireAsync("core/templates").then((templates) => templates.runTemplateJS(js)).catch((e) => window.console.error(e));
}, "runJs");
const savePage = /* @__PURE__ */ __name(async (page, blocks, action) => {
  const result = await fetchOne({
    methodname: "local_retanipage_builder_save_page",
    args: { page: JSON.stringify(page), blocks: JSON.stringify(blocks.map(payload)), action }
  });
  return JSON.parse(result.data);
}, "savePage");
const getRevisions = /* @__PURE__ */ __name(async (pageid) => {
  const result = await fetchOne({
    methodname: "local_retanipage_builder_get_revisions",
    args: { pageid }
  });
  return result.revisions;
}, "getRevisions");
const getRevision = /* @__PURE__ */ __name(async (id) => {
  const result = await fetchOne({ methodname: "local_retanipage_builder_get_revision", args: { id } });
  return JSON.parse(result.data);
}, "getRevision");
const uploadImage = /* @__PURE__ */ __name(async (file, draftitemid, maxbytes) => {
  if (maxbytes > 0 && file.size > maxbytes) {
    throw new Error(`The file is larger than the ${Math.round(maxbytes / 1048576)} MB upload limit.`);
  }
  const body = new FormData();
  body.append("file", file);
  body.append("sesskey", config.sesskey);
  body.append("draftitemid", String(draftitemid || 0));
  const response = await fetch(`${config.wwwroot}/local/retanipage_builder/upload.php`, {
    method: "POST",
    body,
    credentials: "same-origin"
  });
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`Upload failed (${response.status}).`);
  }
  if (!response.ok || data.error || !data.draftitemid) {
    throw new Error(data.error || data.message || `Upload failed (${response.status}).`);
  }
  return data;
}, "uploadImage");
const toast = /* @__PURE__ */ __name((message, type = "success") => {
  requireAsync("core/toast").then((t) => t.add(message, { type })).catch(() => void 0);
}, "toast");
const showError = /* @__PURE__ */ __name((error) => {
  requireAsync("core/notification").then((n) => n.exception(error)).catch(() => window.console.error(error));
}, "showError");
export {
  getRevision,
  getRevisions,
  payload,
  renderBlocks,
  runJs,
  savePage,
  showError,
  signature,
  toast,
  uploadImage
};
//# sourceMappingURL=api.dev.js.map
