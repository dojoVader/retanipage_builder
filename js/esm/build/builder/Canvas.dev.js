var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * The page canvas: a 12 column grid per region, with selection, block tools and drag and drop.
 *
 * @module     local_retanipage_builder/builder/Canvas
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useEffect } from "react";
import { runJs } from "./api";
import { regionOf } from "./useBuilder";
const REGIONS = ["left", "main", "right"];
function Tool({ label, path, onClick, lime }) {
  return /* @__PURE__ */ jsxDEV("button", { type: "button", title: label, "aria-label": label, onClick: (e) => {
    e.stopPropagation();
    onClick();
  }, children: /* @__PURE__ */ jsxDEV(
    "svg",
    {
      "aria-hidden": "true",
      width: "11",
      height: "11",
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2.4",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      className: lime ? "is-lime" : void 0,
      children: /* @__PURE__ */ jsxDEV("path", { d: path }, void 0, false, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
        lineNumber: 71,
        columnNumber: 17
      }, this)
    },
    void 0,
    false,
    {
      fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
      lineNumber: 69,
      columnNumber: 13
    },
    this
  ) }, void 0, false, {
    fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
    lineNumber: 65,
    columnNumber: 9
  }, this);
}
__name(Tool, "Tool");
const stopInteraction = /* @__PURE__ */ __name((e) => {
  if (e.target.closest("a, button, input, label, select, textarea")) {
    e.preventDefault();
  }
}, "stopInteraction");
function BlockContent({ output }) {
  useEffect(() => runJs(output.js), [output]);
  return /* @__PURE__ */ jsxDEV(
    "div",
    {
      className: "rpb-ed-content",
      onClickCapture: stopInteraction,
      onSubmitCapture: (e) => e.preventDefault(),
      dangerouslySetInnerHTML: { __html: output.html }
    },
    void 0,
    false,
    {
      fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
      lineNumber: 92,
      columnNumber: 12
    },
    this
  );
}
__name(BlockContent, "BlockContent");
function Canvas(props) {
  const { doc, types, sel, preview, strings: s, drag, over } = props;
  const sidebars = doc.page.layout === "sidebars";
  const regions = sidebars ? REGIONS : ["main"];
  const cellOver = /* @__PURE__ */ __name((e, b) => {
    if (!drag) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = drag.kind === "new" ? "copy" : "move";
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const pw = el.parentElement.getBoundingClientRect().width;
    const horiz = r.width < pw * 0.8;
    const first = horiz ? e.clientX < r.left + r.width / 2 : e.clientY < r.top + r.height / 2;
    const side = first ? "before" : "after";
    if (!over || over.key !== b.key || over.side !== side || over.horiz !== horiz) {
      props.setOver({ key: b.key, side, horiz });
    }
  }, "cellOver");
  const endOver = /* @__PURE__ */ __name((e, region) => {
    if (!drag) {
      return;
    }
    e.preventDefault();
    if (!over || over.key !== "end" || over.region !== region) {
      props.setOver({ key: "end", region });
    }
  }, "endOver");
  const dropHere = /* @__PURE__ */ __name((e) => {
    if (drag) {
      e.preventDefault();
      e.stopPropagation();
      props.onDrop();
    }
  }, "dropHere");
  return /* @__PURE__ */ jsxDEV("div", { className: `rpb-canvas ${sidebars ? "has-sidebars" : ""} ${preview ? "" : "rpb-editing"}`, children: regions.map((region) => {
    const list = doc.blocks.filter((b) => regionOf(doc, b) === region);
    const empty = !doc.blocks.length && region === "main";
    return /* @__PURE__ */ jsxDEV(
      "div",
      {
        className: `rpb-canvas-region rpb-region-${region}`,
        onDragOver: (e) => endOver(e, region),
        onDrop: dropHere,
        children: [
          sidebars && /* @__PURE__ */ jsxDEV("span", { className: "rpb-region-label rpb-eyebrow", children: s["region" + region] }, void 0, false, {
            fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
            lineNumber: 149,
            columnNumber: 38
          }, this),
          /* @__PURE__ */ jsxDEV("div", { className: "rpb-grid", children: [
            list.map((b) => {
              const t = types[b.type];
              const selected = !preview && b.key === sel;
              const html = props.html(b);
              const indicator = over && over.key === b.key && !(drag?.kind === "move" && drag.key === b.key) ? `drop-${over.side} ${over.horiz ? "is-horiz" : ""}` : "";
              const source = drag?.kind === "move" && drag.key === b.key ? "is-dragsource" : "";
              return /* @__PURE__ */ jsxDEV(
                "div",
                {
                  "data-w": region === "main" ? b.style.w : 12,
                  className: `rpb-cell rpb-ed-cell ${selected ? "is-selected" : ""}
                                            ${b.visible ? "" : "is-hiddenblock"} ${indicator} ${source}`,
                  draggable: !preview,
                  onDragStart: (e) => {
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", b.key);
                    props.onDragStart({ kind: "move", key: b.key });
                  },
                  onDragEnd: props.onDragEnd,
                  onDragOver: (e) => cellOver(e, b),
                  onDrop: dropHere,
                  onClick: (e) => {
                    e.stopPropagation();
                    if (!preview) {
                      props.onSelect(b.key);
                    }
                  },
                  children: [
                    selected && /* @__PURE__ */ jsxDEV(Fragment, { children: [
                      /* @__PURE__ */ jsxDEV("span", { className: "rpb-cell-label", children: [
                        /* @__PURE__ */ jsxDEV(
                          "svg",
                          {
                            "aria-hidden": "true",
                            width: "9",
                            height: "9",
                            viewBox: "0 0 24 24",
                            fill: "currentColor",
                            children: [
                              /* @__PURE__ */ jsxDEV("circle", { cx: "8", cy: "6", r: "2" }, void 0, false, {
                                fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
                                lineNumber: 182,
                                columnNumber: 57
                              }, this),
                              /* @__PURE__ */ jsxDEV("circle", { cx: "16", cy: "6", r: "2" }, void 0, false, {
                                fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
                                lineNumber: 182,
                                columnNumber: 87
                              }, this),
                              /* @__PURE__ */ jsxDEV("circle", { cx: "8", cy: "12", r: "2" }, void 0, false, {
                                fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
                                lineNumber: 183,
                                columnNumber: 57
                              }, this),
                              /* @__PURE__ */ jsxDEV("circle", { cx: "16", cy: "12", r: "2" }, void 0, false, {
                                fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
                                lineNumber: 183,
                                columnNumber: 88
                              }, this),
                              /* @__PURE__ */ jsxDEV("circle", { cx: "8", cy: "18", r: "2" }, void 0, false, {
                                fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
                                lineNumber: 184,
                                columnNumber: 57
                              }, this),
                              /* @__PURE__ */ jsxDEV("circle", { cx: "16", cy: "18", r: "2" }, void 0, false, {
                                fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
                                lineNumber: 184,
                                columnNumber: 88
                              }, this)
                            ]
                          },
                          void 0,
                          true,
                          {
                            fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
                            lineNumber: 180,
                            columnNumber: 53
                          },
                          this
                        ),
                        t.label
                      ] }, void 0, true, {
                        fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
                        lineNumber: 179,
                        columnNumber: 49
                      }, this),
                      /* @__PURE__ */ jsxDEV("div", { className: "rpb-cell-tools", children: [
                        /* @__PURE__ */ jsxDEV(
                          Tool,
                          {
                            label: s.moveearlier,
                            path: "M6 15l6-6 6 6",
                            onClick: () => props.onMove(b.key, -1)
                          },
                          void 0,
                          false,
                          {
                            fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
                            lineNumber: 188,
                            columnNumber: 53
                          },
                          this
                        ),
                        /* @__PURE__ */ jsxDEV(
                          Tool,
                          {
                            label: s.movelater,
                            path: "M6 9l6 6 6-6",
                            onClick: () => props.onMove(b.key, 1)
                          },
                          void 0,
                          false,
                          {
                            fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
                            lineNumber: 190,
                            columnNumber: 53
                          },
                          this
                        ),
                        /* @__PURE__ */ jsxDEV(
                          Tool,
                          {
                            label: s.duplicate,
                            path: "M8 8h12v12H8zM16 8V4H4v12h4",
                            onClick: () => props.onDuplicate(b.key)
                          },
                          void 0,
                          false,
                          {
                            fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
                            lineNumber: 192,
                            columnNumber: 53
                          },
                          this
                        ),
                        /* @__PURE__ */ jsxDEV(
                          Tool,
                          {
                            label: s.deleteblock,
                            path: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
                            lime: true,
                            onClick: () => props.onDelete(b.key)
                          },
                          void 0,
                          false,
                          {
                            fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
                            lineNumber: 194,
                            columnNumber: 53
                          },
                          this
                        )
                      ] }, void 0, true, {
                        fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
                        lineNumber: 187,
                        columnNumber: 49
                      }, this)
                    ] }, void 0, true, {
                      fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
                      lineNumber: 178,
                      columnNumber: 45
                    }, this),
                    !b.visible && !preview && /* @__PURE__ */ jsxDEV("span", { className: "rpb-hiddentag", children: s.hiddenblock }, void 0, false, {
                      fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
                      lineNumber: 199,
                      columnNumber: 68
                    }, this),
                    html === void 0 ? /* @__PURE__ */ jsxDEV("div", { className: "rpb-ed-content", children: /* @__PURE__ */ jsxDEV("div", { className: "rpb-ed-loading", children: [
                      t.label,
                      "\u2026"
                    ] }, void 0, true, {
                      fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
                      lineNumber: 201,
                      columnNumber: 79
                    }, this) }, void 0, false, {
                      fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
                      lineNumber: 201,
                      columnNumber: 47
                    }, this) : /* @__PURE__ */ jsxDEV(BlockContent, { output: html }, void 0, false, {
                      fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
                      lineNumber: 202,
                      columnNumber: 47
                    }, this)
                  ]
                },
                b.key,
                true,
                {
                  fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
                  lineNumber: 159,
                  columnNumber: 37
                },
                this
              );
            }),
            !preview && /* @__PURE__ */ jsxDEV("div", { className: `rpb-endzone ${empty ? "is-empty" : ""} ${list.length ? "" : "is-regionempty"}
                                    ${over?.key === "end" && over.region === region ? "is-over" : ""}`, children: [
              /* @__PURE__ */ jsxDEV("span", { children: "+" }, void 0, false, {
                fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
                lineNumber: 209,
                columnNumber: 37
              }, this),
              empty ? s.dropstart : s.dropend,
              empty && props.templates.some((t) => t.blocks.length) && /* @__PURE__ */ jsxDEV("div", { className: "rpb-templates", role: "group", "aria-label": s.choosetemplate, children: [
                /* @__PURE__ */ jsxDEV("span", { className: "rpb-eyebrow", children: s.choosetemplate }, void 0, false, {
                  fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
                  lineNumber: 212,
                  columnNumber: 45
                }, this),
                /* @__PURE__ */ jsxDEV("div", { className: "rpb-templates-grid", children: props.templates.filter((t) => t.blocks.length).map((t) => /* @__PURE__ */ jsxDEV(
                  "button",
                  {
                    type: "button",
                    className: "rpb-template",
                    onClick: (e) => {
                      e.stopPropagation();
                      props.onUseTemplate(t);
                    },
                    children: [
                      /* @__PURE__ */ jsxDEV("strong", { children: t.name }, void 0, false, {
                        fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
                        lineNumber: 220,
                        columnNumber: 57
                      }, this),
                      /* @__PURE__ */ jsxDEV("span", { className: "rpb-small rpb-muted", children: t.description }, void 0, false, {
                        fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
                        lineNumber: 221,
                        columnNumber: 57
                      }, this)
                    ]
                  },
                  t.key,
                  true,
                  {
                    fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
                    lineNumber: 215,
                    columnNumber: 53
                  },
                  this
                )) }, void 0, false, {
                  fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
                  lineNumber: 213,
                  columnNumber: 45
                }, this)
              ] }, void 0, true, {
                fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
                lineNumber: 211,
                columnNumber: 41
              }, this)
            ] }, void 0, true, {
              fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
              lineNumber: 207,
              columnNumber: 33
            }, this)
          ] }, void 0, true, {
            fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
            lineNumber: 150,
            columnNumber: 25
          }, this)
        ]
      },
      region,
      true,
      {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
        lineNumber: 147,
        columnNumber: 21
      },
      this
    );
  }) }, void 0, false, {
    fileName: "public/local/retanipage_builder/js/esm/src/builder/Canvas.tsx",
    lineNumber: 142,
    columnNumber: 9
  }, this);
}
__name(Canvas, "Canvas");
export {
  Canvas as default
};
//# sourceMappingURL=Canvas.dev.js.map
