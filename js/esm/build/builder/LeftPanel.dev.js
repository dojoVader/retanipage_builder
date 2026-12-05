var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * Left panel of the builder: block palette, layers and revision history.
 *
 * @module     local_retanipage_builder/builder/LeftPanel
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useEffect, useState } from "react";
import { getRevisions, showError } from "./api";
import { regionOf } from "./useBuilder";
function TypeIcon({ type, size = 14 }) {
  return /* @__PURE__ */ jsxDEV("span", { className: `rpb-tile-icon ${type.source === "moodle" ? "is-moodle" : ""}`, "aria-hidden": "true", children: /* @__PURE__ */ jsxDEV(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      children: /* @__PURE__ */ jsxDEV("path", { d: type.icon }, void 0, false, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
        lineNumber: 36,
        columnNumber: 62
      }, this)
    },
    void 0,
    false,
    {
      fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
      lineNumber: 35,
      columnNumber: 13
    },
    this
  ) }, void 0, false, {
    fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
    lineNumber: 34,
    columnNumber: 9
  }, this);
}
__name(TypeIcon, "TypeIcon");
function Palette({ types, groups: palette, strings: s, onAdd, onDragType, onDragEnd }) {
  const [search, setSearch] = useState("");
  const q = search.trim().toLowerCase();
  const matches = /* @__PURE__ */ __name((t) => !t.locked && (!q || t.label.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)), "matches");
  const groups = palette.map(({ key, name }) => ({
    name,
    items: Object.values(types).filter((t) => t.group === key && matches(t))
  })).filter((g) => g.items.length);
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    /* @__PURE__ */ jsxDEV("label", { className: "rpb-search rpb-search-block", children: [
      /* @__PURE__ */ jsxDEV("span", { className: "sr-only", children: s.searchblocks }, void 0, false, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
        lineNumber: 72,
        columnNumber: 17
      }, this),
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
          children: [
            /* @__PURE__ */ jsxDEV("circle", { cx: "11", cy: "11", r: "7" }, void 0, false, {
              fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
              lineNumber: 74,
              columnNumber: 59
            }, this),
            /* @__PURE__ */ jsxDEV("path", { d: "M20 20l-3.5-3.5" }, void 0, false, {
              fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
              lineNumber: 74,
              columnNumber: 91
            }, this)
          ]
        },
        void 0,
        true,
        {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
          lineNumber: 73,
          columnNumber: 17
        },
        this
      ),
      /* @__PURE__ */ jsxDEV("input", { type: "search", value: search, placeholder: s.searchblocks, onChange: (e) => setSearch(e.target.value) }, void 0, false, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
        lineNumber: 75,
        columnNumber: 17
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
      lineNumber: 71,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "rpb-palette-scroll", children: [
      groups.map((g) => /* @__PURE__ */ jsxDEV("div", { className: "rpb-palette-group", children: [
        /* @__PURE__ */ jsxDEV("span", { className: "rpb-eyebrow", children: g.name }, void 0, false, {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
          lineNumber: 80,
          columnNumber: 25
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "rpb-palette", children: g.items.map((t) => /* @__PURE__ */ jsxDEV(
          "button",
          {
            type: "button",
            className: "rpb-tile",
            draggable: true,
            title: t.description,
            onClick: () => onAdd(t.type),
            onDragEnd,
            onDragStart: (e) => {
              e.dataTransfer.effectAllowed = "copy";
              e.dataTransfer.setData("text/plain", t.type);
              onDragType(t.type);
            },
            children: [
              /* @__PURE__ */ jsxDEV(TypeIcon, { type: t }, void 0, false, {
                fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
                lineNumber: 90,
                columnNumber: 37
              }, this),
              /* @__PURE__ */ jsxDEV("span", { children: t.label }, void 0, false, {
                fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
                lineNumber: 90,
                columnNumber: 58
              }, this)
            ]
          },
          t.type,
          true,
          {
            fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
            lineNumber: 83,
            columnNumber: 33
          },
          this
        )) }, void 0, false, {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
          lineNumber: 81,
          columnNumber: 25
        }, this)
      ] }, g.name, true, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
        lineNumber: 79,
        columnNumber: 21
      }, this)),
      !groups.length && /* @__PURE__ */ jsxDEV("span", { className: "rpb-small rpb-muted", children: s.noblocksmatch }, void 0, false, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
        lineNumber: 96,
        columnNumber: 36
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
      lineNumber: 77,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "rpb-palette-help rpb-small rpb-muted", children: s.palettehelp }, void 0, false, {
      fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
      lineNumber: 98,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
    lineNumber: 70,
    columnNumber: 9
  }, this);
}
__name(Palette, "Palette");
function Layers({ doc, types, sel, strings: s, onSelect, onMove }) {
  if (!doc.blocks.length) {
    return /* @__PURE__ */ jsxDEV("span", { className: "rpb-small rpb-muted rpb-pad", children: s.nolayers }, void 0, false, {
      fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
      lineNumber: 106,
      columnNumber: 16
    }, this);
  }
  const regions = doc.page.layout === "sidebars" ? ["left", "main", "right"] : ["main"];
  return /* @__PURE__ */ jsxDEV("div", { className: "rpb-layers", children: regions.map((region) => /* @__PURE__ */ jsxDEV("div", { children: [
    regions.length > 1 && /* @__PURE__ */ jsxDEV("span", { className: "rpb-eyebrow", children: s["region" + region] }, void 0, false, {
      fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
      lineNumber: 113,
      columnNumber: 44
    }, this),
    doc.blocks.filter((b) => regionOf(doc, b) === region).map((b, i) => /* @__PURE__ */ jsxDEV(
      "div",
      {
        role: "button",
        tabIndex: 0,
        className: `rpb-layer ${b.key === sel ? "is-selected" : ""} ${b.visible ? "" : "is-hidden"}`,
        onClick: () => onSelect(b.key),
        onKeyDown: (e) => {
          if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) {
            e.preventDefault();
            onSelect(b.key);
          }
        },
        children: [
          /* @__PURE__ */ jsxDEV("span", { className: "rpb-mono rpb-muted rpb-layer-n", children: String(i + 1).padStart(2, "0") }, void 0, false, {
            fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
            lineNumber: 124,
            columnNumber: 29
          }, this),
          /* @__PURE__ */ jsxDEV(TypeIcon, { type: types[b.type], size: 12 }, void 0, false, {
            fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
            lineNumber: 125,
            columnNumber: 29
          }, this),
          /* @__PURE__ */ jsxDEV("span", { className: "rpb-ellipsis rpb-flex", children: types[b.type].label }, void 0, false, {
            fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
            lineNumber: 126,
            columnNumber: 29
          }, this),
          /* @__PURE__ */ jsxDEV("span", { className: "rpb-mono rpb-muted rpb-small", children: [
            b.style.w,
            "/12"
          ] }, void 0, true, {
            fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
            lineNumber: 127,
            columnNumber: 29
          }, this),
          /* @__PURE__ */ jsxDEV(
            "button",
            {
              type: "button",
              className: "rpb-mini",
              title: s.moveearlier,
              "aria-label": s.moveearlier,
              onClick: (e) => {
                e.stopPropagation();
                onMove(b.key, -1);
              },
              children: "\u25B2"
            },
            void 0,
            false,
            {
              fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
              lineNumber: 128,
              columnNumber: 29
            },
            this
          ),
          /* @__PURE__ */ jsxDEV(
            "button",
            {
              type: "button",
              className: "rpb-mini",
              title: s.movelater,
              "aria-label": s.movelater,
              onClick: (e) => {
                e.stopPropagation();
                onMove(b.key, 1);
              },
              children: "\u25BC"
            },
            void 0,
            false,
            {
              fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
              lineNumber: 133,
              columnNumber: 29
            },
            this
          )
        ]
      },
      b.key,
      true,
      {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
        lineNumber: 115,
        columnNumber: 25
      },
      this
    ))
  ] }, region, true, {
    fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
    lineNumber: 112,
    columnNumber: 17
  }, this)) }, void 0, false, {
    fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
    lineNumber: 110,
    columnNumber: 9
  }, this);
}
__name(Layers, "Layers");
function History({ doc, strings: s, savedAt, onRestore }) {
  const [revisions, setRevisions] = useState(null);
  useEffect(() => {
    let live = true;
    setRevisions(null);
    getRevisions(doc.page.id).then((list) => live && setRevisions(list)).catch((e) => {
      showError(e);
      if (live) {
        setRevisions([]);
      }
    });
    return () => {
      live = false;
    };
  }, [doc.page.id, savedAt]);
  if (revisions === null) {
    return /* @__PURE__ */ jsxDEV("span", { className: "rpb-small rpb-muted rpb-pad", children: s.loading }, void 0, false, {
      fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
      lineNumber: 163,
      columnNumber: 16
    }, this);
  }
  if (!revisions.length) {
    return /* @__PURE__ */ jsxDEV("span", { className: "rpb-small rpb-muted rpb-pad", children: s.norevisions }, void 0, false, {
      fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
      lineNumber: 166,
      columnNumber: 16
    }, this);
  }
  return /* @__PURE__ */ jsxDEV("div", { className: "rpb-revisions", children: revisions.map((r) => /* @__PURE__ */ jsxDEV("div", { className: "rpb-revision", children: [
    /* @__PURE__ */ jsxDEV("div", { className: "rpb-flex rpb-min0", children: [
      /* @__PURE__ */ jsxDEV("span", { className: "rpb-strongish", children: [
        "#",
        r.revision,
        " \xB7 ",
        r.note,
        r.live && /* @__PURE__ */ jsxDEV(Fragment, { children: [
          " ",
          /* @__PURE__ */ jsxDEV("span", { className: "rpb-badge is-published", children: [
            /* @__PURE__ */ jsxDEV("span", { className: "rpb-badge-dot" }, void 0, false, {
              fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
              lineNumber: 174,
              columnNumber: 73
            }, this),
            s.live
          ] }, void 0, true, {
            fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
            lineNumber: 174,
            columnNumber: 32
          }, this)
        ] }, void 0, true, {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
          lineNumber: 174,
          columnNumber: 29
        }, this)
      ] }, void 0, true, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
        lineNumber: 173,
        columnNumber: 25
      }, this),
      /* @__PURE__ */ jsxDEV("span", { className: "rpb-small rpb-muted rpb-ellipsis", children: [
        r.time,
        r.author ? ` \xB7 ${r.author}` : ""
      ] }, void 0, true, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
        lineNumber: 176,
        columnNumber: 25
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
      lineNumber: 172,
      columnNumber: 21
    }, this),
    /* @__PURE__ */ jsxDEV("button", { type: "button", className: "rpb-btn rpb-btn-sm", onClick: () => onRestore(r.id), children: s.restorerevision }, void 0, false, {
      fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
      lineNumber: 178,
      columnNumber: 21
    }, this)
  ] }, r.id, true, {
    fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
    lineNumber: 171,
    columnNumber: 17
  }, this)) }, void 0, false, {
    fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
    lineNumber: 169,
    columnNumber: 9
  }, this);
}
__name(History, "History");
function LeftPanel(props) {
  const { tab, setTab, doc, strings: s } = props;
  const tabs = [["blocks", s.blocks], ["layers", `${s.layers} \xB7 ${doc.blocks.length}`]];
  if (doc.page.id && props.features.revisions) {
    tabs.push(["history", s.history]);
  }
  return /* @__PURE__ */ jsxDEV("aside", { className: "rpb-left", children: [
    /* @__PURE__ */ jsxDEV("div", { className: "rpb-seg rpb-lefttabs", role: "tablist", children: tabs.map(([key, label]) => /* @__PURE__ */ jsxDEV(
      "button",
      {
        type: "button",
        role: "tab",
        "aria-selected": tab === key,
        "aria-pressed": tab === key,
        onClick: () => setTab(key),
        children: label
      },
      key,
      false,
      {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
        lineNumber: 203,
        columnNumber: 21
      },
      this
    )) }, void 0, false, {
      fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
      lineNumber: 201,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "rpb-leftbody", children: [
      tab === "blocks" && /* @__PURE__ */ jsxDEV(Palette, { ...props }, void 0, false, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
        lineNumber: 208,
        columnNumber: 38
      }, this),
      tab === "layers" && /* @__PURE__ */ jsxDEV(Layers, { ...props }, void 0, false, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
        lineNumber: 209,
        columnNumber: 38
      }, this),
      tab === "history" && doc.page.id > 0 && props.features.revisions && /* @__PURE__ */ jsxDEV(History, { ...props }, void 0, false, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
        lineNumber: 210,
        columnNumber: 86
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
      lineNumber: 207,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/retanipage_builder/js/esm/src/builder/LeftPanel.tsx",
    lineNumber: 200,
    columnNumber: 9
  }, this);
}
__name(LeftPanel, "LeftPanel");
export {
  TypeIcon,
  LeftPanel as default
};
//# sourceMappingURL=LeftPanel.dev.js.map
