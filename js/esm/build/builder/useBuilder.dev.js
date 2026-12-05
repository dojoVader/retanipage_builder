var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * Builder state: the document (page + blocks), undo and redo history, selection and block operations.
 *
 * @module     local_retanipage_builder/builder/useBuilder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useCallback, useRef, useState } from "react";
const HISTORY_LIMIT = 80;
const PAD = { S: 14, M: 20, L: 36 };
const STYLE_DEFAULTS = {
  radius: 0,
  inner: "Square",
  bgc: "",
  fg: "",
  bs: "Auto",
  bw: 1,
  bc: "",
  shadow: "None",
  opacity: 100,
  scale: 100,
  font: "Sans",
  mt: 0
};
let counter = 0;
const keyed = /* @__PURE__ */ __name((block) => {
  const copy = structuredClone(block);
  copy.key = copy.id ? `b${copy.id}` : `n${++counter}`;
  return copy;
}, "keyed");
const regionOf = /* @__PURE__ */ __name((doc, block) => doc.page.layout === "sidebars" ? block.region : "main", "regionOf");
const getBlockValue = /* @__PURE__ */ __name((b, key) => {
  const [scope, name] = key.split(".");
  if (scope === "content") {
    return b.content[name];
  }
  if (scope === "art") {
    return b.art ? b.art[name] : "";
  }
  if (scope === "style") {
    if (name === "padpx") {
      return b.style.padpx ?? PAD[b.style.pad || "M"];
    }
    if (name === "w") {
      return String(b.style.w);
    }
    return b.style[name] ?? STYLE_DEFAULTS[name] ?? "";
  }
  return b[key];
}, "getBlockValue");
const setBlockValue = /* @__PURE__ */ __name((b, key, value) => {
  const [scope, name] = key.split(".");
  if (scope === "content") {
    b.content[name] = value;
  } else if (scope === "art") {
    b.art = { ...b.art ?? { kind: "Orbit", color: "Lime", seed: 1 }, [name]: value };
  } else if (scope === "style") {
    if (name === "w") {
      value = Number(value);
    }
    if (name === "pad") {
      delete b.style.padpx;
    }
    if (value === "" || value === null) {
      delete b.style[name];
    } else {
      b.style[name] = value;
    }
  } else {
    b[key] = value;
  }
}, "setBlockValue");
function useBuilder(initial, types) {
  const [doc, setDoc] = useState(initial);
  const [sel, setSel] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [historySize, setHistorySize] = useState({ undo: 0, redo: 0 });
  const hist = useRef([]);
  const fut = useRef([]);
  const lastCoalesce = useRef(null);
  const docRef = useRef(doc);
  docRef.current = doc;
  const selRef = useRef(sel);
  selRef.current = sel;
  const syncSize = /* @__PURE__ */ __name(() => setHistorySize({ undo: hist.current.length, redo: fut.current.length }), "syncSize");
  const commit = useCallback((fn, coalesce = null) => {
    const current = docRef.current;
    if (!coalesce || coalesce !== lastCoalesce.current) {
      hist.current.push(JSON.stringify({ doc: current, sel: selRef.current }));
      if (hist.current.length > HISTORY_LIMIT) {
        hist.current.shift();
      }
    }
    lastCoalesce.current = coalesce;
    fut.current = [];
    const draft = structuredClone(current);
    fn(draft);
    docRef.current = draft;
    setDoc(draft);
    setDirty(true);
    syncSize();
  }, []);
  const step = useCallback((from, to) => {
    const entry = from.current.pop();
    if (!entry) {
      return;
    }
    to.current.push(JSON.stringify({ doc: docRef.current, sel: selRef.current }));
    const data = JSON.parse(entry);
    lastCoalesce.current = null;
    docRef.current = data.doc;
    setDoc(data.doc);
    setSel(data.doc.blocks.some((b) => b.key === data.sel) ? data.sel : null);
    setDirty(true);
    syncSize();
  }, []);
  const undo = useCallback(() => step(hist, fut), [step]);
  const redo = useCallback(() => step(fut, hist), [step]);
  const reset = useCallback((next, nextSel) => {
    hist.current = [];
    fut.current = [];
    lastCoalesce.current = null;
    docRef.current = next;
    setDoc(next);
    setSel(nextSel);
    setDirty(false);
    syncSize();
  }, []);
  const patchBlock = useCallback((key, fn) => {
    const patchDoc = /* @__PURE__ */ __name((d) => {
      const target = d.blocks.find((x) => x.key === key);
      if (target) {
        fn(target);
      }
    }, "patchDoc");
    const patchEntry = /* @__PURE__ */ __name((entry) => {
      const data = JSON.parse(entry);
      patchDoc(data.doc);
      return JSON.stringify(data);
    }, "patchEntry");
    hist.current = hist.current.map(patchEntry);
    fut.current = fut.current.map(patchEntry);
    const draft = structuredClone(docRef.current);
    patchDoc(draft);
    docRef.current = draft;
    setDoc(draft);
  }, []);
  const select = useCallback((key) => {
    lastCoalesce.current = null;
    setSel(key);
  }, []);
  const make = /* @__PURE__ */ __name((type, region = "main") => {
    const block = keyed({ ...types[type].defaults, id: 0 });
    block.region = docRef.current.page.layout === "sidebars" ? region : "main";
    return block;
  }, "make");
  const add = /* @__PURE__ */ __name((type) => {
    const current = docRef.current.blocks.find((b) => b.key === selRef.current);
    const block = make(type, current?.region);
    commit((d) => {
      const i = current ? d.blocks.findIndex((b) => b.key === current.key) + 1 : d.blocks.length;
      d.blocks.splice(i, 0, block);
    });
    setSel(block.key);
  }, "add");
  const remove = /* @__PURE__ */ __name((key) => {
    commit((d) => {
      d.blocks = d.blocks.filter((b) => b.key !== key);
    });
    if (selRef.current === key) {
      setSel(null);
    }
  }, "remove");
  const duplicate = /* @__PURE__ */ __name((key) => {
    const source = docRef.current.blocks.find((b) => b.key === key);
    if (!source) {
      return;
    }
    const copy = keyed({ ...structuredClone(source), id: 0 });
    if ("instanceid" in copy.content) {
      copy.content.instanceid = 0;
    }
    if (copy.content.imgsource === "file" && !copy.content.draftitemid) {
      copy.content.imgsource = "abstract";
      delete copy.content.imageurl;
    }
    for (const value of Object.values(copy.content)) {
      if (Array.isArray(value)) {
        value.forEach((item) => {
          if (item && typeof item === "object" && item.image === "file" && !item.draftitemid) {
            item.image = "";
            delete item.imageurl;
          }
        });
      }
    }
    commit((d) => {
      d.blocks.splice(d.blocks.findIndex((b) => b.key === key) + 1, 0, copy);
    });
    setSel(copy.key);
  }, "duplicate");
  const move = /* @__PURE__ */ __name((key, dir) => {
    const d0 = docRef.current;
    const block = d0.blocks.find((b) => b.key === key);
    if (!block) {
      return;
    }
    const siblings = d0.blocks.filter((b) => regionOf(d0, b) === regionOf(d0, block));
    const j = siblings.indexOf(block) + dir;
    if (j < 0 || j >= siblings.length) {
      return;
    }
    commit((d) => {
      const a = d.blocks.findIndex((b2) => b2.key === key);
      const b = d.blocks.findIndex((x) => x.key === siblings[j].key);
      [d.blocks[a], d.blocks[b]] = [d.blocks[b], d.blocks[a]];
    });
  }, "move");
  const drop = /* @__PURE__ */ __name((drag, target) => {
    if (drag.kind === "move" && target.key === drag.key) {
      return;
    }
    const item = drag.kind === "new" ? make(drag.type) : null;
    let movedKey = "";
    commit((d) => {
      let block;
      if (drag.kind === "move") {
        const i = d.blocks.findIndex((b) => b.key === drag.key);
        block = d.blocks.splice(i, 1)[0];
        movedKey = block.key;
      } else {
        block = item;
      }
      let index;
      let region;
      if (target.key === "end") {
        region = target.region ?? "main";
        const inRegion = d.blocks.filter((b) => regionOf(d, b) === region);
        index = inRegion.length ? d.blocks.indexOf(inRegion[inRegion.length - 1]) + 1 : d.blocks.length;
      } else {
        const t = d.blocks.find((b) => b.key === target.key);
        region = t.region;
        index = d.blocks.indexOf(t) + (target.side === "after" ? 1 : 0);
      }
      if (d.page.layout === "sidebars") {
        block.region = region;
      }
      d.blocks.splice(index, 0, block);
    });
    setSel(item ? item.key : movedKey);
  }, "drop");
  return {
    doc,
    sel,
    dirty,
    historySize,
    commit,
    undo,
    redo,
    reset,
    select,
    add,
    remove,
    duplicate,
    move,
    drop,
    setDirty,
    patchBlock
  };
}
__name(useBuilder, "useBuilder");
export {
  PAD,
  STYLE_DEFAULTS,
  useBuilder as default,
  getBlockValue,
  keyed,
  regionOf,
  setBlockValue
};
//# sourceMappingURL=useBuilder.dev.js.map
