var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * The page builder: header, palette/layers/history, canvas and inspector.
 *
 * Mounted by core/react_autoinit from edit.php (html_writer::react_component), with the props built there.
 *
 * @module     local_retanipage_builder/builder/Builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Pending from "@moodle/lms/core/pending";
import { getRevision, savePage, showError, toast, uploadImage } from "./api";
import Canvas from "./Canvas";
import Fields from "./Fields";
import LeftPanel, { TypeIcon } from "./LeftPanel";
import useBlockHtml from "./useBlockHtml";
import useBuilder, { getBlockValue, keyed, setBlockValue } from "./useBuilder";
const LOCK_ICON = "M5 11h14v10H5zM8 11V7a4 4 0 018 0v4";
const OUTSIDE_IGNORE = [
  ".rpb-ed-cell",
  ".rpb-inspector",
  ".modal",
  "a",
  "button",
  "input",
  "select",
  "textarea",
  "label",
  "summary",
  '[role="button"]',
  '[role="tab"]',
  '[draggable="true"]',
  '[contenteditable="true"]'
].join(", ");
const DEVICES = {
  desktop: { width: 0, icon: "M3 4h18v12H3zM8 20h8M12 16v4" },
  tablet: { width: 768, icon: "M6 3h12v18H6zM11 18h2" },
  mobile: { width: 390, icon: "M8 3h8v18H8zM11 18h2" }
};
function IconButton({ label, path, onClick, disabled, pressed }) {
  return /* @__PURE__ */ jsxDEV(
    "button",
    {
      type: "button",
      className: "rpb-icon-btn",
      title: label,
      "aria-label": label,
      disabled,
      "aria-pressed": pressed,
      onClick,
      children: /* @__PURE__ */ jsxDEV(
        "svg",
        {
          "aria-hidden": "true",
          width: "15",
          height: "15",
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: "1.8",
          strokeLinecap: "round",
          strokeLinejoin: "round",
          children: /* @__PURE__ */ jsxDEV("path", { d: path }, void 0, false, {
            fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
            lineNumber: 61,
            columnNumber: 80
          }, this)
        },
        void 0,
        false,
        {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
          lineNumber: 60,
          columnNumber: 13
        },
        this
      )
    },
    void 0,
    false,
    {
      fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
      lineNumber: 58,
      columnNumber: 9
    },
    this
  );
}
__name(IconButton, "IconButton");
function Builder(props) {
  const { strings: s } = props;
  const initial = useMemo(() => ({ page: props.page, blocks: props.blocks.map(keyed) }), []);
  const b = useBuilder(initial, props.types);
  const { doc, sel, dirty } = b;
  const lockedTypes = doc.blocks.filter((x) => x.locked || !props.types[x.type]).map((x) => x.type).join(",");
  const types = useMemo(() => {
    const all = { ...props.types };
    for (const type of lockedTypes ? lockedTypes.split(",") : []) {
      all[type] ??= {
        type,
        label: s.lockedblock.replace("{$a}", type),
        description: s.lockedblockhelp,
        source: "retani",
        group: "",
        icon: LOCK_ICON,
        locked: true,
        groups: [],
        defaults: { id: 0, type, region: "main", visible: true, content: {}, style: { w: 12 }, customcss: "", art: null }
      };
    }
    return all;
  }, [props.types, lockedTypes, s]);
  const [device, setDevice] = useState("desktop");
  const [preview, setPreview] = useState(false);
  const [tab, setTab] = useState("blocks");
  const [drag, setDrag] = useState(null);
  const [over, setOver] = useState(null);
  const [saving, setSaving] = useState(false);
  const [haschanges, setHaschanges] = useState(!!props.haschanges);
  const [viewurl, setViewurl] = useState(props.urls.view);
  const [savedAt, setSavedAt] = useState(0);
  const [canvasWidth, setCanvasWidth] = useState(0);
  const frame = useRef(null);
  const html = useBlockHtml(doc.blocks, doc.page.id, (key, instanceid) => b.patchBlock(key, (block) => {
    block.content.instanceid = instanceid;
  }));
  const selected = preview ? void 0 : doc.blocks.find((x) => x.key === sel);
  useLayoutEffect(() => {
    const el = frame.current;
    if (!el) {
      return void 0;
    }
    const observer = new ResizeObserver(() => setCanvasWidth(Math.round(el.getBoundingClientRect().width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const save = useCallback(async (action) => {
    if (saving) {
      return;
    }
    setSaving(true);
    const pending = new Pending("local_retanipage_builder/save");
    try {
      const result = await savePage(doc.page, doc.blocks, action);
      const isnew = !doc.page.id;
      const selid = sel ? result.idmap[sel] : 0;
      b.reset({ page: result.page, blocks: result.blocks.map(keyed) }, selid ? `b${selid}` : null);
      setHaschanges(result.haschanges);
      setViewurl(result.viewurl);
      setSavedAt(Date.now());
      if (isnew) {
        window.history.replaceState(null, "", `${props.urls.edit}?id=${result.page.id}`);
      }
      const messages = {
        draft: s.draftsaved,
        publish: s.publishedto.replace("{$a}", result.viewurl),
        unpublish: s.unpublished,
        archive: s.archivedmsg
      };
      toast(messages[action]);
    } catch (e) {
      showError(e);
    } finally {
      setSaving(false);
      pending.resolve();
    }
  }, [saving, doc, sel, b, props.urls.edit, s]);
  const restoreRevision = /* @__PURE__ */ __name(async (id) => {
    const pending = new Pending("local_retanipage_builder/restore");
    try {
      const data = await getRevision(id);
      b.commit((d) => {
        d.page = { ...d.page, ...data.page, access: { ...d.page.access, ...data.access } };
        d.blocks = data.blocks.map(keyed);
      });
      b.select(null);
      toast(s.restored);
    } catch (e) {
      showError(e);
    } finally {
      pending.resolve();
    }
  }, "restoreRevision");
  const keys = useRef({ b, save, preview, sel });
  keys.current = { b, save, preview, sel };
  useEffect(() => {
    const onKey = /* @__PURE__ */ __name((e) => {
      const { b: api, save: doSave, preview: inPreview, sel: current } = keys.current;
      const target = e.target;
      const typing = ["input", "textarea", "select"].includes((target.tagName || "").toLowerCase()) || target.isContentEditable;
      const mod = e.metaKey || e.ctrlKey;
      const modal = !!document.querySelector(".modal.show");
      const key = e.key.toLowerCase();
      if (mod && key === "z" && !typing) {
        e.preventDefault();
        if (e.shiftKey) {
          api.redo();
        } else {
          api.undo();
        }
      } else if (mod && key === "y" && !typing) {
        e.preventDefault();
        api.redo();
      } else if (mod && key === "s") {
        e.preventDefault();
        doSave("draft");
      } else if ((e.key === "Delete" || e.key === "Backspace") && !typing && current && !inPreview && !modal) {
        e.preventDefault();
        api.remove(current);
      } else if (e.key === "Escape" && !modal) {
        if (inPreview) {
          setPreview(false);
        } else if (current) {
          api.select(null);
        }
      }
    }, "onKey");
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    const onClick = /* @__PURE__ */ __name((e) => {
      const { b: api, preview: inPreview, sel: current } = keys.current;
      const target = e.target;
      if (!current || inPreview || !target?.closest || !target.closest(".rpb-builder")) {
        return;
      }
      if (target.closest(OUTSIDE_IGNORE) || document.querySelector(".modal.show")) {
        return;
      }
      api.select(null);
    }, "onClick");
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  useEffect(() => {
    if (!dirty) {
      return void 0;
    }
    const warn = /* @__PURE__ */ __name((e) => {
      e.preventDefault();
      e.returnValue = s.leavewarning;
    }, "warn");
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, s.leavewarning]);
  const setBlockField = /* @__PURE__ */ __name((block, key, value, opts = {}) => {
    b.commit((d) => {
      const target = d.blocks.find((x) => x.key === block.key);
      if (target) {
        setBlockValue(target, key, value);
      }
    }, opts.coalesce ? `${block.key}:${key}` : null);
  }, "setBlockField");
  const resetStyle = /* @__PURE__ */ __name((block) => {
    b.commit((d) => {
      const target = d.blocks.find((x) => x.key === block.key);
      if (target) {
        target.style = { w: target.style.w, bg: target.style.bg, pad: target.style.pad };
        target.customcss = "";
      }
    });
  }, "resetStyle");
  const itemAt = /* @__PURE__ */ __name((block, key) => {
    const [scope, list, index] = key.split(".");
    const items = scope === "content" ? block.content[list] : null;
    return Array.isArray(items) && index !== void 0 ? items[Number(index)] ?? null : null;
  }, "itemAt");
  const upload = /* @__PURE__ */ __name(async (block, key, file) => {
    const pending = new Pending("local_retanipage_builder/upload");
    try {
      const item = itemAt(block, key);
      const result = await uploadImage(file, (item ? item.draftitemid : block.content.draftitemid) || 0, props.maxbytes);
      b.commit((d) => {
        const target = d.blocks.find((x) => x.key === block.key);
        if (!target) {
          return;
        }
        const targetItem = itemAt(target, key);
        if (targetItem) {
          targetItem.draftitemid = result.draftitemid;
          targetItem.image = "file";
          targetItem.imageurl = result.url;
        } else {
          target.content.draftitemid = result.draftitemid;
          target.content.imgsource = "file";
          target.content.imageurl = result.url;
        }
      });
    } finally {
      pending.resolve();
    }
  }, "upload");
  const setPageField = /* @__PURE__ */ __name((key, value, opts = {}) => {
    const [scope, name] = key.split(".");
    b.commit((d) => {
      if (scope === "access") {
        d.page.access = { ...d.page.access, [name]: value };
      } else {
        d.page[name] = name === "slug" ? String(value).toLowerCase().replace(/[^a-z0-9-]+/g, "-") : value;
      }
    }, opts.coalesce ? key : null);
  }, "setPageField");
  const pageGroups = useMemo(() => {
    const groups = [...props.pagefields];
    if (doc.page.id) {
      const opts = [];
      if (doc.page.status !== "draft") {
        opts.push({ value: "unpublish", label: s.unpublish });
      }
      if (doc.page.status !== "archived") {
        opts.push({ value: "archive", label: s.archive, danger: true });
      }
      if (opts.length) {
        groups.push({ name: s.statusgroup, fields: [{ key: "status", kind: "buttons", hint: s.statushelp, opts }] });
      }
    }
    return groups;
  }, [props.pagefields, doc.page.id, doc.page.status, s]);
  const fieldStrings = {
    uploading: s.uploading,
    uploadfailed: s.uploadfailed,
    chooseimage: s.chooseimage,
    replaceimage: s.replaceimage,
    imagemissing: s.imagemissing,
    auto: s.auto,
    additem: s.additem,
    removeitem: s.removeitem,
    itemn: s.itemn,
    moveearlier: s.moveearlier,
    movelater: s.movelater
  };
  let statuslabel;
  let dot = "is-grey";
  if (saving) {
    statuslabel = s.saving;
  } else if (dirty) {
    statuslabel = s.unsaved;
    dot = "is-amber";
  } else if (doc.page.status === "published") {
    statuslabel = haschanges ? s.publishedchanges : s.published;
    dot = haschanges ? "is-grey" : "is-lime";
  } else if (doc.page.status === "archived") {
    statuslabel = s.archived;
  } else {
    statuslabel = doc.page.id ? s.draftsaved : s.notsaved;
  }
  const endDrag = /* @__PURE__ */ __name(() => {
    setDrag(null);
    setOver(null);
  }, "endDrag");
  const width = DEVICES[device].width;
  return /* @__PURE__ */ jsxDEV("div", { className: `rpb-builder ${preview ? "is-preview" : ""} ${drag ? "is-dragging" : ""} rpb-device-${device}`, children: [
    /* @__PURE__ */ jsxDEV("header", { className: "rpb-topbar", children: [
      /* @__PURE__ */ jsxDEV("a", { className: "rpb-brand", href: props.urls.pages, title: s.allpages, children: [
        /* @__PURE__ */ jsxDEV(
          "svg",
          {
            className: "rpb-brand-back",
            "aria-hidden": "true",
            width: "14",
            height: "14",
            viewBox: "0 0 24 24",
            fill: "none",
            stroke: "currentColor",
            strokeWidth: "2",
            strokeLinecap: "round",
            strokeLinejoin: "round",
            children: /* @__PURE__ */ jsxDEV("path", { d: "M15 6l-6 6 6 6" }, void 0, false, {
              fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
              lineNumber: 354,
              columnNumber: 25
            }, this)
          },
          void 0,
          false,
          {
            fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
            lineNumber: 352,
            columnNumber: 21
          },
          this
        ),
        /* @__PURE__ */ jsxDEV("span", { className: "rpb-logo", children: [
          "retani",
          /* @__PURE__ */ jsxDEV("span", { className: "rpb-logo-dot", children: "." }, void 0, false, {
            fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
            lineNumber: 356,
            columnNumber: 54
          }, this)
        ] }, void 0, true, {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
          lineNumber: 356,
          columnNumber: 21
        }, this),
        /* @__PURE__ */ jsxDEV("span", { className: "visually-hidden", children: s.allpages }, void 0, false, {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
          lineNumber: 357,
          columnNumber: 21
        }, this)
      ] }, void 0, true, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
        lineNumber: 351,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV("span", { className: "rpb-topbar-divider", "aria-hidden": "true" }, void 0, false, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
        lineNumber: 359,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "rpb-topbar-title rpb-min0", children: [
        /* @__PURE__ */ jsxDEV("span", { className: "rpb-topbar-label", children: s.builderlabel }, void 0, false, {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
          lineNumber: 361,
          columnNumber: 21
        }, this),
        /* @__PURE__ */ jsxDEV("span", { className: "rpb-topbar-page rpb-ellipsis", children: doc.page.title }, void 0, false, {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
          lineNumber: 362,
          columnNumber: 21
        }, this)
      ] }, void 0, true, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
        lineNumber: 360,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV("span", { className: "rpb-status", "aria-live": "polite", children: [
        /* @__PURE__ */ jsxDEV("span", { className: `rpb-dot ${dot}` }, void 0, false, {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
          lineNumber: 364,
          columnNumber: 65
        }, this),
        statuslabel
      ] }, void 0, true, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
        lineNumber: 364,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV("span", { className: "rpb-flex" }, void 0, false, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
        lineNumber: 365,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "rpb-seg rpb-devices", role: "group", "aria-label": s.canvas, children: Object.keys(DEVICES).map((name) => /* @__PURE__ */ jsxDEV(
        "button",
        {
          type: "button",
          title: s[name],
          "aria-label": s[name],
          "aria-pressed": device === name,
          onClick: () => setDevice(name),
          children: /* @__PURE__ */ jsxDEV(
            "svg",
            {
              "aria-hidden": "true",
              width: "15",
              height: "15",
              viewBox: "0 0 24 24",
              fill: "none",
              stroke: "currentColor",
              strokeWidth: "1.8",
              strokeLinecap: "round",
              strokeLinejoin: "round",
              children: /* @__PURE__ */ jsxDEV("path", { d: DEVICES[name].icon }, void 0, false, {
                fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
                lineNumber: 371,
                columnNumber: 96
              }, this)
            },
            void 0,
            false,
            {
              fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
              lineNumber: 370,
              columnNumber: 29
            },
            this
          )
        },
        name,
        false,
        {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
          lineNumber: 368,
          columnNumber: 25
        },
        this
      )) }, void 0, false, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
        lineNumber: 366,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV("span", { className: "rpb-canvaswidth", title: s.canvas, children: [
        canvasWidth,
        "px"
      ] }, void 0, true, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
        lineNumber: 375,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV("span", { className: "rpb-flex" }, void 0, false, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
        lineNumber: 376,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "rpb-topbar-actions", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "rpb-history", children: [
          /* @__PURE__ */ jsxDEV(
            IconButton,
            {
              label: s.undo,
              path: "M9 14L4 9l5-5M4 9h11a5 5 0 010 10h-3",
              onClick: b.undo,
              disabled: !b.historySize.undo
            },
            void 0,
            false,
            {
              fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
              lineNumber: 379,
              columnNumber: 25
            },
            this
          ),
          /* @__PURE__ */ jsxDEV(
            IconButton,
            {
              label: s.redo,
              path: "M15 14l5-5-5-5M20 9H9a5 5 0 000 10h3",
              onClick: b.redo,
              disabled: !b.historySize.redo
            },
            void 0,
            false,
            {
              fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
              lineNumber: 381,
              columnNumber: 25
            },
            this
          )
        ] }, void 0, true, {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
          lineNumber: 378,
          columnNumber: 21
        }, this),
        /* @__PURE__ */ jsxDEV("button", { type: "button", className: "rpb-btn rpb-btn-preview", "aria-pressed": preview, onClick: () => {
          setPreview(!preview);
          b.select(null);
        }, children: [
          /* @__PURE__ */ jsxDEV(
            "svg",
            {
              "aria-hidden": "true",
              width: "14",
              height: "14",
              viewBox: "0 0 24 24",
              fill: "none",
              stroke: "currentColor",
              strokeWidth: "2",
              strokeLinecap: "round",
              strokeLinejoin: "round",
              children: [
                /* @__PURE__ */ jsxDEV("path", { d: "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" }, void 0, false, {
                  fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
                  lineNumber: 390,
                  columnNumber: 29
                }, this),
                /* @__PURE__ */ jsxDEV("circle", { cx: "12", cy: "12", r: "3" }, void 0, false, {
                  fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
                  lineNumber: 390,
                  columnNumber: 86
                }, this)
              ]
            },
            void 0,
            true,
            {
              fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
              lineNumber: 388,
              columnNumber: 25
            },
            this
          ),
          preview ? s.exitpreview : s.preview
        ] }, void 0, true, {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
          lineNumber: 384,
          columnNumber: 21
        }, this),
        viewurl && /* @__PURE__ */ jsxDEV("a", { className: "rpb-btn", href: viewurl, target: "_blank", rel: "noopener", children: s.viewpage }, void 0, false, {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
          lineNumber: 394,
          columnNumber: 33
        }, this),
        /* @__PURE__ */ jsxDEV("button", { type: "button", className: "rpb-btn", disabled: saving, onClick: () => save("draft"), children: s.savedraft }, void 0, false, {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
          lineNumber: 395,
          columnNumber: 21
        }, this),
        /* @__PURE__ */ jsxDEV(
          "button",
          {
            type: "button",
            className: "rpb-btn rpb-btn-primary rpb-btn-publish",
            disabled: saving,
            onClick: () => save("publish"),
            children: [
              s.publish,
              /* @__PURE__ */ jsxDEV("span", { className: "rpb-dot is-lime", "aria-hidden": "true" }, void 0, false, {
                fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
                lineNumber: 397,
                columnNumber: 68
              }, this)
            ]
          },
          void 0,
          true,
          {
            fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
            lineNumber: 396,
            columnNumber: 21
          },
          this
        )
      ] }, void 0, true, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
        lineNumber: 377,
        columnNumber: 17
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
      lineNumber: 350,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "rpb-workspace", children: [
      !preview && /* @__PURE__ */ jsxDEV(
        LeftPanel,
        {
          tab,
          setTab,
          doc,
          types,
          sel,
          strings: s,
          savedAt,
          groups: props.palettegroups,
          features: props.features,
          onAdd: b.add,
          onDragType: (type) => setDrag({ kind: "new", type }),
          onDragEnd: endDrag,
          onSelect: b.select,
          onMove: b.move,
          onRestore: restoreRevision
        },
        void 0,
        false,
        {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
          lineNumber: 403,
          columnNumber: 21
        },
        this
      ),
      /* @__PURE__ */ jsxDEV("main", { className: "rpb-stage", onClick: () => !preview && b.select(null), children: /* @__PURE__ */ jsxDEV("div", { ref: frame, className: "rpb-frame", style: width ? { width: `${width}px` } : void 0, children: [
        /* @__PURE__ */ jsxDEV("div", { className: "rpb-framenav", "aria-hidden": "true", children: [
          /* @__PURE__ */ jsxDEV("span", { className: "rpb-logo", children: [
            "retani",
            /* @__PURE__ */ jsxDEV("span", { className: "rpb-logo-dot", children: "." }, void 0, false, {
              fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
              lineNumber: 412,
              columnNumber: 62
            }, this)
          ] }, void 0, true, {
            fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
            lineNumber: 412,
            columnNumber: 29
          }, this),
          /* @__PURE__ */ jsxDEV("span", { className: "rpb-framenav-links", children: [
            /* @__PURE__ */ jsxDEV("span", { children: s.home }, void 0, false, {
              fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
              lineNumber: 414,
              columnNumber: 33
            }, this),
            /* @__PURE__ */ jsxDEV("span", { children: s.dashboard }, void 0, false, {
              fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
              lineNumber: 414,
              columnNumber: 54
            }, this),
            /* @__PURE__ */ jsxDEV("span", { children: s.mycourses }, void 0, false, {
              fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
              lineNumber: 414,
              columnNumber: 80
            }, this),
            /* @__PURE__ */ jsxDEV("span", { className: "is-current rpb-ellipsis", children: doc.page.title }, void 0, false, {
              fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
              lineNumber: 415,
              columnNumber: 33
            }, this)
          ] }, void 0, true, {
            fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
            lineNumber: 413,
            columnNumber: 29
          }, this),
          /* @__PURE__ */ jsxDEV("span", { className: "rpb-flex" }, void 0, false, {
            fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
            lineNumber: 417,
            columnNumber: 29
          }, this),
          /* @__PURE__ */ jsxDEV("span", { className: "rpb-avatar", children: props.user.initials }, void 0, false, {
            fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
            lineNumber: 418,
            columnNumber: 29
          }, this)
        ] }, void 0, true, {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
          lineNumber: 411,
          columnNumber: 25
        }, this),
        /* @__PURE__ */ jsxDEV(
          Canvas,
          {
            doc,
            types,
            sel,
            preview,
            strings: s,
            html,
            drag,
            over,
            setOver,
            onDragStart: setDrag,
            onDragEnd: endDrag,
            onDrop: () => {
              if (drag && over) {
                b.drop(drag, over);
              }
              endDrag();
            },
            onSelect: b.select,
            onMove: b.move,
            onDuplicate: b.duplicate,
            onDelete: (key) => {
              b.remove(key);
              toast(s.blockdeleted);
            },
            templates: props.templates,
            onUseTemplate: (template) => b.commit((d) => {
              d.blocks = template.blocks.map(keyed);
            })
          },
          void 0,
          false,
          {
            fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
            lineNumber: 420,
            columnNumber: 25
          },
          this
        ),
        /* @__PURE__ */ jsxDEV("div", { className: "rpb-framefoot", "aria-hidden": "true", children: /* @__PURE__ */ jsxDEV("span", { children: [
          "\xA9 ",
          (/* @__PURE__ */ new Date()).getFullYear(),
          " ",
          props.sitename
        ] }, void 0, true, {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
          lineNumber: 438,
          columnNumber: 29
        }, this) }, void 0, false, {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
          lineNumber: 437,
          columnNumber: 25
        }, this)
      ] }, void 0, true, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
        lineNumber: 410,
        columnNumber: 21
      }, this) }, void 0, false, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
        lineNumber: 409,
        columnNumber: 17
      }, this),
      !preview && /* @__PURE__ */ jsxDEV("aside", { className: "rpb-inspector", children: selected ? /* @__PURE__ */ jsxDEV(Fragment, { children: [
        /* @__PURE__ */ jsxDEV("div", { className: "rpb-insp-head", children: [
          /* @__PURE__ */ jsxDEV(TypeIcon, { type: types[selected.type] }, void 0, false, {
            fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
            lineNumber: 448,
            columnNumber: 37
          }, this),
          /* @__PURE__ */ jsxDEV("div", { className: "rpb-flex rpb-min0", children: [
            /* @__PURE__ */ jsxDEV("span", { className: "rpb-strongish", children: types[selected.type].label }, void 0, false, {
              fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
              lineNumber: 450,
              columnNumber: 41
            }, this),
            /* @__PURE__ */ jsxDEV("span", { className: "rpb-mono rpb-muted rpb-tiny", children: [
              "block_",
              selected.type,
              selected.id ? ` \xB7 #${selected.id}` : ""
            ] }, void 0, true, {
              fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
              lineNumber: 451,
              columnNumber: 41
            }, this)
          ] }, void 0, true, {
            fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
            lineNumber: 449,
            columnNumber: 37
          }, this),
          /* @__PURE__ */ jsxDEV(
            "button",
            {
              type: "button",
              className: "rpb-icon-btn rpb-icon-btn-plain",
              title: s.close,
              "aria-label": s.close,
              onClick: () => b.select(null),
              children: /* @__PURE__ */ jsxDEV(
                "svg",
                {
                  "aria-hidden": "true",
                  width: "13",
                  height: "13",
                  viewBox: "0 0 24 24",
                  fill: "none",
                  stroke: "currentColor",
                  strokeWidth: "2.2",
                  strokeLinecap: "round",
                  children: /* @__PURE__ */ jsxDEV("path", { d: "M6 6l12 12M18 6L6 18" }, void 0, false, {
                    fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
                    lineNumber: 459,
                    columnNumber: 45
                  }, this)
                },
                void 0,
                false,
                {
                  fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
                  lineNumber: 457,
                  columnNumber: 41
                },
                this
              )
            },
            void 0,
            false,
            {
              fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
              lineNumber: 455,
              columnNumber: 37
            },
            this
          )
        ] }, void 0, true, {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
          lineNumber: 447,
          columnNumber: 33
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "rpb-insp-body", children: [
          types[selected.type].locked && /* @__PURE__ */ jsxDEV("p", { className: "rpb-small rpb-muted rpb-locked-help", children: s.lockedblockhelp }, void 0, false, {
            fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
            lineNumber: 465,
            columnNumber: 41
          }, this),
          /* @__PURE__ */ jsxDEV(
            Fields,
            {
              groups: types[selected.type].groups,
              strings: fieldStrings,
              get: (key) => getBlockValue(selected, key),
              set: (key, value, opts) => setBlockField(selected, key, value, opts),
              filter: (f) => !f.pagelayout || f.pagelayout === doc.page.layout,
              getImage: (key) => (itemAt(selected, key)?.imageurl ?? selected.content.imageurl) || "",
              onAction: (key) => key === "resetstyle" && resetStyle(selected),
              onUpload: (key, file) => upload(selected, key, file)
            },
            void 0,
            false,
            {
              fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
              lineNumber: 467,
              columnNumber: 37
            },
            this
          )
        ] }, selected.key, true, {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
          lineNumber: 463,
          columnNumber: 33
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "rpb-insp-foot", children: [
          /* @__PURE__ */ jsxDEV(
            "button",
            {
              type: "button",
              className: "rpb-btn rpb-flex",
              onClick: () => b.duplicate(selected.key),
              children: s.duplicate
            },
            void 0,
            false,
            {
              fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
              lineNumber: 476,
              columnNumber: 37
            },
            this
          ),
          /* @__PURE__ */ jsxDEV("button", { type: "button", className: "rpb-btn rpb-btn-primary rpb-flex", onClick: () => {
            b.remove(selected.key);
            toast(s.blockdeleted);
          }, children: s.deleteblock }, void 0, false, {
            fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
            lineNumber: 478,
            columnNumber: 37
          }, this)
        ] }, void 0, true, {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
          lineNumber: 475,
          columnNumber: 33
        }, this)
      ] }, void 0, true, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
        lineNumber: 446,
        columnNumber: 29
      }, this) : /* @__PURE__ */ jsxDEV(Fragment, { children: [
        /* @__PURE__ */ jsxDEV("div", { className: "rpb-insp-head", children: [
          /* @__PURE__ */ jsxDEV(TypeIcon, { type: { icon: "M6 3h9l4 4v14H6zM14 3v5h5", source: "retani" } }, void 0, false, {
            fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
            lineNumber: 487,
            columnNumber: 37
          }, this),
          /* @__PURE__ */ jsxDEV("div", { className: "rpb-flex rpb-min0", children: [
            /* @__PURE__ */ jsxDEV("span", { className: "rpb-strongish", children: s.pagesettings }, void 0, false, {
              fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
              lineNumber: 489,
              columnNumber: 41
            }, this),
            /* @__PURE__ */ jsxDEV("span", { className: "rpb-mono rpb-muted rpb-tiny rpb-ellipsis", children: [
              props.urls.pathprefix,
              doc.page.slug
            ] }, void 0, true, {
              fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
              lineNumber: 490,
              columnNumber: 41
            }, this)
          ] }, void 0, true, {
            fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
            lineNumber: 488,
            columnNumber: 37
          }, this)
        ] }, void 0, true, {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
          lineNumber: 486,
          columnNumber: 33
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "rpb-insp-body", children: /* @__PURE__ */ jsxDEV(
          Fields,
          {
            groups: pageGroups,
            strings: fieldStrings,
            get: (key) => {
              const [scope, name] = key.split(".");
              return scope === "access" ? doc.page.access[name] : doc.page[name];
            },
            set: setPageField,
            onAction: (action) => save(action)
          },
          void 0,
          false,
          {
            fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
            lineNumber: 496,
            columnNumber: 37
          },
          this
        ) }, void 0, false, {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
          lineNumber: 495,
          columnNumber: 33
        }, this)
      ] }, void 0, true, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
        lineNumber: 485,
        columnNumber: 29
      }, this) }, void 0, false, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
        lineNumber: 444,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
      lineNumber: 401,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/retanipage_builder/js/esm/src/builder/Builder.tsx",
    lineNumber: 349,
    columnNumber: 9
  }, this);
}
__name(Builder, "Builder");
export {
  Builder as default
};
//# sourceMappingURL=Builder.dev.js.map
