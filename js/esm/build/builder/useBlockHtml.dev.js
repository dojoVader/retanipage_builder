var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * Server-rendered block HTML for the canvas, cached by block signature.
 *
 * The server renderer is the one the live page uses, so the canvas matches it. Only blocks whose data changed are
 * sent, batched and debounced. Moodle blocks come back with the JavaScript they need and, the first time, with the
 * id of the block instance created for them, which is handed to onInstance so the builder keeps it.
 *
 * @module     local_retanipage_builder/builder/useBlockHtml
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useEffect, useRef, useState } from "react";
import Pending from "@moodle/lms/core/pending";
import { renderBlocks, showError, signature } from "./api";
const DELAY = 220;
const CACHE_LIMIT = 300;
function useBlockHtml(blocks, pageid, onInstance) {
  const cache = useRef(/* @__PURE__ */ new Map());
  const inflight = useRef(/* @__PURE__ */ new Set());
  const instanceCallback = useRef(onInstance);
  instanceCallback.current = onInstance;
  const [, setVersion] = useState(0);
  useEffect(() => {
    const missing = blocks.filter((b) => {
      const sig = signature(b);
      return !cache.current.has(sig) && !inflight.current.has(sig);
    });
    if (!missing.length) {
      return void 0;
    }
    const timer = window.setTimeout(async () => {
      const sent = new Map(missing.map((b) => [b.key, b]));
      const sigs = new Map(missing.map((b) => [b.key, signature(b)]));
      sigs.forEach((sig) => inflight.current.add(sig));
      const pending = new Pending("local_retanipage_builder/render");
      try {
        const results = await renderBlocks(missing, pageid);
        results.forEach(({ key, html, js, instanceid }) => {
          const block = sent.get(key);
          if (!block) {
            return;
          }
          if (cache.current.size > CACHE_LIMIT) {
            cache.current.delete(cache.current.keys().next().value);
          }
          const output = { html, js };
          cache.current.set(sigs.get(key), output);
          if (instanceid && instanceid !== block.content.instanceid) {
            cache.current.set(signature({ ...block, content: { ...block.content, instanceid } }), output);
            instanceCallback.current(key, instanceid);
          }
        });
        setVersion((v) => v + 1);
      } catch (e) {
        showError(e);
      } finally {
        sigs.forEach((sig) => inflight.current.delete(sig));
        pending.resolve();
      }
    }, DELAY);
    return () => window.clearTimeout(timer);
  }, [blocks, pageid]);
  return (block) => cache.current.get(signature(block));
}
__name(useBlockHtml, "useBlockHtml");
export {
  useBlockHtml as default
};
//# sourceMappingURL=useBlockHtml.dev.js.map
