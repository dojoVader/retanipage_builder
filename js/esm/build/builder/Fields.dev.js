var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * Inspector field groups. Specs come from block_types.php (blocks) and edit.php (page settings).
 *
 * @module     local_retanipage_builder/builder/Fields
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useId, useRef, useState } from "react";
const isShown = /* @__PURE__ */ __name((field, get) => !field.showif || Object.entries(field.showif).every(([key, want]) => {
  const value = get(key);
  return typeof want === "boolean" ? !!value === want : String(value) === String(want);
}), "isShown");
function ImageField({ field, url, strings, onUpload }) {
  const input = useRef(null);
  const [status, setStatus] = useState("");
  const choose = /* @__PURE__ */ __name(async (file) => {
    if (!file || !onUpload) {
      return;
    }
    setStatus(strings.uploading);
    try {
      await onUpload(field.key, file);
      setStatus("");
    } catch (e) {
      setStatus(`${strings.uploadfailed} ${e.message}`);
    }
  }, "choose");
  return /* @__PURE__ */ jsxDEV("div", { className: "rpb-imagefield", children: [
    url ? /* @__PURE__ */ jsxDEV("img", { src: url, alt: "", className: "rpb-imagefield-preview" }, void 0, false, {
      fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
      lineNumber: 77,
      columnNumber: 20
    }, this) : /* @__PURE__ */ jsxDEV("span", { className: "rpb-imagefield-empty rpb-muted", children: strings.imagemissing }, void 0, false, {
      fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
      lineNumber: 78,
      columnNumber: 19
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "rpb-imagefield-actions", children: [
      /* @__PURE__ */ jsxDEV("button", { type: "button", className: "rpb-btn rpb-btn-sm", onClick: () => input.current?.click(), children: url ? strings.replaceimage : strings.chooseimage }, void 0, false, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
        lineNumber: 80,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV(
        "input",
        {
          ref: input,
          type: "file",
          className: "d-none",
          tabIndex: -1,
          "aria-label": field.label,
          accept: "image/png,image/jpeg,image/gif,image/webp,image/avif",
          onChange: (e) => {
            choose(e.target.files?.[0]);
            e.target.value = "";
          }
        },
        void 0,
        false,
        {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
          lineNumber: 83,
          columnNumber: 17
        },
        this
      )
    ] }, void 0, true, {
      fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
      lineNumber: 79,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("span", { className: "rpb-small rpb-muted", "aria-live": "polite", children: status }, void 0, false, {
      fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
      lineNumber: 90,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
    lineNumber: 76,
    columnNumber: 9
  }, this);
}
__name(ImageField, "ImageField");
function ItemsField({ field, props }) {
  const { get, set, strings: s } = props;
  const raw = get(field.key);
  const items = Array.isArray(raw) ? raw : [];
  const [open, setOpen] = useState(items.length ? 0 : null);
  const subs = field.fields ?? [];
  const max = field.max ?? 50;
  const write = /* @__PURE__ */ __name((next, coalesce = false) => set(field.key, next, { coalesce }), "write");
  const move = /* @__PURE__ */ __name((i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= items.length) {
      return;
    }
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    write(next);
    setOpen(j);
  }, "move");
  const add = /* @__PURE__ */ __name(() => {
    const blank = { ...field.blank ?? {} };
    delete blank.key;
    write([...items, blank]);
    setOpen(items.length);
  }, "add");
  const remove = /* @__PURE__ */ __name((i) => {
    write(items.filter((_x, n) => n !== i));
    setOpen(null);
  }, "remove");
  return /* @__PURE__ */ jsxDEV("div", { className: "rpb-field rpb-items", children: [
    /* @__PURE__ */ jsxDEV("div", { className: "rpb-field-head", children: [
      /* @__PURE__ */ jsxDEV("span", { className: "rpb-field-label", children: field.label }, void 0, false, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
        lineNumber: 127,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV("span", { className: "rpb-mono rpb-muted rpb-hint", children: [
        items.length,
        "/",
        max
      ] }, void 0, true, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
        lineNumber: 128,
        columnNumber: 17
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
      lineNumber: 126,
      columnNumber: 13
    }, this),
    items.map((item, i) => {
      const title = String(item[field.itemlabel ?? ""] ?? "").trim() || (s.itemn ?? "#{$a}").replace(
        "{$a}",
        String(i + 1)
      );
      const sub = {
        ...props,
        get: /* @__PURE__ */ __name((key) => item[key], "get"),
        set: /* @__PURE__ */ __name((key, value, opts) => write(
          items.map((it, n) => n === i ? { ...it, [key]: value } : it),
          !!opts?.coalesce
        ), "set"),
        getImage: /* @__PURE__ */ __name(() => item.imageurl || "", "getImage"),
        onUpload: /* @__PURE__ */ __name((key, file) => props.onUpload ? props.onUpload(`${field.key}.${i}.${key}`, file) : Promise.resolve(), "onUpload")
      };
      return /* @__PURE__ */ jsxDEV("div", { className: `rpb-item ${open === i ? "is-open" : ""}`, children: [
        /* @__PURE__ */ jsxDEV("div", { className: "rpb-item-head", children: [
          /* @__PURE__ */ jsxDEV(
            "button",
            {
              type: "button",
              className: "rpb-item-toggle rpb-ellipsis",
              "aria-expanded": open === i,
              onClick: () => setOpen(open === i ? null : i),
              children: [
                /* @__PURE__ */ jsxDEV("span", { className: "rpb-mono rpb-muted", children: String(i + 1).padStart(2, "0") }, void 0, false, {
                  fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
                  lineNumber: 147,
                  columnNumber: 33
                }, this),
                " ",
                title
              ]
            },
            void 0,
            true,
            {
              fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
              lineNumber: 145,
              columnNumber: 29
            },
            this
          ),
          /* @__PURE__ */ jsxDEV(
            "button",
            {
              type: "button",
              className: "rpb-mini",
              title: s.moveearlier,
              "aria-label": s.moveearlier,
              disabled: i === 0,
              onClick: () => move(i, -1),
              children: "\u25B2"
            },
            void 0,
            false,
            {
              fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
              lineNumber: 149,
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
              disabled: i === items.length - 1,
              onClick: () => move(i, 1),
              children: "\u25BC"
            },
            void 0,
            false,
            {
              fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
              lineNumber: 151,
              columnNumber: 29
            },
            this
          ),
          /* @__PURE__ */ jsxDEV(
            "button",
            {
              type: "button",
              className: "rpb-mini rpb-danger",
              title: s.removeitem,
              "aria-label": `${s.removeitem} ${title}`,
              onClick: () => remove(i),
              children: "\u2715"
            },
            void 0,
            false,
            {
              fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
              lineNumber: 153,
              columnNumber: 29
            },
            this
          )
        ] }, void 0, true, {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
          lineNumber: 144,
          columnNumber: 25
        }, this),
        open === i && /* @__PURE__ */ jsxDEV("div", { className: "rpb-item-body", children: subs.filter((f) => isShown(f, sub.get)).map((f) => /* @__PURE__ */ jsxDEV(Field, { field: f, props: sub }, f.key, false, {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
          lineNumber: 158,
          columnNumber: 85
        }, this)) }, void 0, false, {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
          lineNumber: 157,
          columnNumber: 29
        }, this)
      ] }, item.key || `i${i}`, true, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
        lineNumber: 143,
        columnNumber: 21
      }, this);
    }),
    /* @__PURE__ */ jsxDEV(
      "button",
      {
        type: "button",
        className: "rpb-btn rpb-btn-sm rpb-btn-block",
        disabled: items.length >= max,
        onClick: add,
        children: [
          "+ ",
          field.addlabel ?? s.additem
        ]
      },
      void 0,
      true,
      {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
        lineNumber: 164,
        columnNumber: 13
      },
      this
    )
  ] }, void 0, true, {
    fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
    lineNumber: 125,
    columnNumber: 9
  }, this);
}
__name(ItemsField, "ItemsField");
function Field({ field, props }) {
  const id = useId();
  const { get, set, strings } = props;
  const value = get(field.key);
  const opts = field.opts ?? [];
  if (field.kind === "items") {
    return /* @__PURE__ */ jsxDEV(ItemsField, { field, props }, void 0, false, {
      fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
      lineNumber: 178,
      columnNumber: 16
    }, this);
  }
  if (field.kind === "button") {
    return /* @__PURE__ */ jsxDEV("div", { className: "rpb-field", children: /* @__PURE__ */ jsxDEV("button", { type: "button", className: "rpb-btn rpb-btn-block", onClick: () => props.onAction?.(field.key), children: field.label }, void 0, false, {
      fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
      lineNumber: 184,
      columnNumber: 17
    }, this) }, void 0, false, {
      fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
      lineNumber: 183,
      columnNumber: 13
    }, this);
  }
  if (field.kind === "buttons") {
    return /* @__PURE__ */ jsxDEV("div", { className: "rpb-field rpb-field-buttons", children: opts.map((o) => /* @__PURE__ */ jsxDEV(
      "button",
      {
        type: "button",
        className: `rpb-btn rpb-btn-sm ${o.danger ? "rpb-danger" : ""}`,
        onClick: () => props.onAction?.(String(o.value)),
        children: o.label
      },
      o.value,
      false,
      {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
        lineNumber: 194,
        columnNumber: 21
      },
      this
    )) }, void 0, false, {
      fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
      lineNumber: 192,
      columnNumber: 13
    }, this);
  }
  let control;
  switch (field.kind) {
    case "text":
      control = /* @__PURE__ */ jsxDEV(
        "input",
        {
          id,
          className: "rpb-input",
          value: value ?? "",
          maxLength: field.maxlength,
          onChange: (e) => set(field.key, e.target.value, { coalesce: true })
        },
        void 0,
        false,
        {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
          lineNumber: 204,
          columnNumber: 23
        },
        this
      );
      break;
    case "area":
      control = /* @__PURE__ */ jsxDEV(
        "textarea",
        {
          id,
          className: `rpb-input ${field.mono ? "rpb-mono" : ""}`,
          rows: field.rows ?? 4,
          value: value ?? "",
          maxLength: field.maxlength,
          onChange: (e) => set(field.key, e.target.value, { coalesce: true })
        },
        void 0,
        false,
        {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
          lineNumber: 208,
          columnNumber: 23
        },
        this
      );
      break;
    case "seg":
      control = /* @__PURE__ */ jsxDEV("div", { className: "rpb-seg rpb-seg-fill", role: "group", "aria-labelledby": id, children: opts.map((o) => /* @__PURE__ */ jsxDEV(
        "button",
        {
          type: "button",
          "aria-pressed": String(value) === String(o.value),
          onClick: () => set(field.key, o.value),
          children: o.label
        },
        o.value,
        false,
        {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
          lineNumber: 216,
          columnNumber: 25
        },
        this
      )) }, void 0, false, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
        lineNumber: 214,
        columnNumber: 17
      }, this);
      break;
    case "toggle":
      control = /* @__PURE__ */ jsxDEV(
        "button",
        {
          id,
          type: "button",
          className: "rpb-switch",
          role: "switch",
          "aria-checked": !!value,
          onClick: () => set(field.key, !value),
          children: /* @__PURE__ */ jsxDEV("span", {}, void 0, false, {
            fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
            lineNumber: 224,
            columnNumber: 56
          }, this)
        },
        void 0,
        false,
        {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
          lineNumber: 223,
          columnNumber: 23
        },
        this
      );
      break;
    case "range":
      control = /* @__PURE__ */ jsxDEV(
        "input",
        {
          id,
          type: "range",
          className: "rpb-range",
          min: field.min,
          max: field.max,
          step: field.step ?? 1,
          value,
          onChange: (e) => set(field.key, Number(e.target.value), { coalesce: true })
        },
        void 0,
        false,
        {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
          lineNumber: 227,
          columnNumber: 23
        },
        this
      );
      break;
    case "color": {
      const hex = /^#[0-9a-fA-F]{6}$/.test(value || "") ? value : "#111111";
      control = /* @__PURE__ */ jsxDEV("div", { className: "rpb-colorrow", children: [
        /* @__PURE__ */ jsxDEV(
          "input",
          {
            type: "color",
            value: hex,
            "aria-label": field.label,
            onChange: (e) => set(field.key, e.target.value, { coalesce: true })
          },
          void 0,
          false,
          {
            fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
            lineNumber: 234,
            columnNumber: 21
          },
          this
        ),
        /* @__PURE__ */ jsxDEV(
          "input",
          {
            id,
            className: "rpb-input rpb-mono",
            value: value ?? "",
            placeholder: strings.auto ?? "Auto",
            onChange: (e) => set(field.key, e.target.value, { coalesce: true })
          },
          void 0,
          false,
          {
            fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
            lineNumber: 236,
            columnNumber: 21
          },
          this
        )
      ] }, void 0, true, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
        lineNumber: 233,
        columnNumber: 17
      }, this);
      break;
    }
    case "select":
      control = /* @__PURE__ */ jsxDEV(
        "select",
        {
          id,
          className: "rpb-select rpb-select-full",
          value: String(value ?? ""),
          onChange: (e) => set(field.key, e.target.value),
          children: opts.map((o) => /* @__PURE__ */ jsxDEV("option", { value: String(o.value), children: o.label }, o.value, false, {
            fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
            lineNumber: 246,
            columnNumber: 38
          }, this))
        },
        void 0,
        false,
        {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
          lineNumber: 244,
          columnNumber: 17
        },
        this
      );
      break;
    case "checklist": {
      const chosen = new Set((value ?? []).map(String));
      control = opts.length ? /* @__PURE__ */ jsxDEV("div", { className: "rpb-checklist", role: "group", "aria-labelledby": id, children: opts.map((o) => /* @__PURE__ */ jsxDEV("label", { className: "rpb-check", children: [
        /* @__PURE__ */ jsxDEV("input", { type: "checkbox", checked: chosen.has(String(o.value)), onChange: (e) => {
          const next = new Set(chosen);
          if (e.target.checked) {
            next.add(String(o.value));
          } else {
            next.delete(String(o.value));
          }
          set(field.key, [...next].map(Number));
        } }, void 0, false, {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
          lineNumber: 256,
          columnNumber: 29
        }, this),
        o.label
      ] }, o.value, true, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
        lineNumber: 255,
        columnNumber: 25
      }, this)) }, void 0, false, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
        lineNumber: 253,
        columnNumber: 17
      }, this) : /* @__PURE__ */ jsxDEV("span", { className: "rpb-muted rpb-small", children: field.empty }, void 0, false, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
        lineNumber: 268,
        columnNumber: 17
      }, this);
      break;
    }
    case "image":
      control = /* @__PURE__ */ jsxDEV(
        ImageField,
        {
          field,
          url: props.getImage?.(field.key) ?? "",
          strings,
          onUpload: props.onUpload
        },
        void 0,
        false,
        {
          fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
          lineNumber: 272,
          columnNumber: 23
        },
        this
      );
      break;
  }
  const grouped = ["seg", "checklist", "image"].includes(field.kind);
  const hint = field.kind === "range" ? `${value}${field.unit ?? ""}` : field.hint ?? "";
  return /* @__PURE__ */ jsxDEV("div", { className: "rpb-field", children: [
    /* @__PURE__ */ jsxDEV("div", { className: "rpb-field-head", children: [
      grouped ? /* @__PURE__ */ jsxDEV("span", { id, className: "rpb-field-label", children: field.label }, void 0, false, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
        lineNumber: 281,
        columnNumber: 28
      }, this) : /* @__PURE__ */ jsxDEV("label", { htmlFor: id, className: "rpb-field-label", children: field.label }, void 0, false, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
        lineNumber: 282,
        columnNumber: 23
      }, this),
      /* @__PURE__ */ jsxDEV("span", { className: "rpb-mono rpb-muted rpb-hint", children: hint }, void 0, false, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
        lineNumber: 283,
        columnNumber: 17
      }, this)
    ] }, void 0, true, {
      fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
      lineNumber: 280,
      columnNumber: 13
    }, this),
    control
  ] }, void 0, true, {
    fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
    lineNumber: 279,
    columnNumber: 9
  }, this);
}
__name(Field, "Field");
function Fields(props) {
  return /* @__PURE__ */ jsxDEV(Fragment, { children: props.groups.map((group) => {
    const fields = group.fields.filter((f) => isShown(f, props.get) && (!props.filter || props.filter(f)));
    if (!fields.length) {
      return null;
    }
    return /* @__PURE__ */ jsxDEV("div", { className: "rpb-group", children: [
      /* @__PURE__ */ jsxDEV("span", { className: "rpb-eyebrow", children: group.name }, void 0, false, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
        lineNumber: 306,
        columnNumber: 25
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "rpb-group-fields", children: fields.map((f) => /* @__PURE__ */ jsxDEV(Field, { field: f, props }, f.key, false, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
        lineNumber: 308,
        columnNumber: 48
      }, this)) }, void 0, false, {
        fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
        lineNumber: 307,
        columnNumber: 25
      }, this)
    ] }, group.name, true, {
      fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
      lineNumber: 305,
      columnNumber: 21
    }, this);
  }) }, void 0, false, {
    fileName: "public/local/retanipage_builder/js/esm/src/builder/Fields.tsx",
    lineNumber: 298,
    columnNumber: 9
  }, this);
}
__name(Fields, "Fields");
export {
  Fields as default,
  isShown
};
//# sourceMappingURL=Fields.dev.js.map
