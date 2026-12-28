import { hoverChecks } from "./hover.js";
import { parse } from "parse5";
// No DOM is built from user input. We use parse5 offsets to edit only reviewed attributes.
const native = new Set([
  "button",
  "input",
  "select",
  "textarea",
  "a",
  "summary",
]);
const managed = new Set(
  "tab tablist menu menubar toolbar grid tree listbox radiogroup menuitem option radio".split(
    " ",
  ),
);
function inspect(src) {
  const tree = parse(src, { sourceCodeLocationInfo: true }),
    els = [],
    ids = new Map(),
    labels = new Map(),
    issues = [],
    route = [];
  const attrs = (n) =>
    Object.fromEntries((n.attrs || []).map((o) => [o.name, o.value]));
  const todo = [{ n: tree, group: false, hidden: false }];
  while (todo.length) {
    let { n, group, hidden } = todo.pop();
    const a = attrs(n);
    if (n.tagName) {
      group = group || managed.has((a.role || "").trim().toLowerCase());
      hidden =
        hidden ||
        "hidden" in a ||
        "inert" in a ||
        (n.tagName === "input" && a.type?.toLowerCase() === "hidden");
      if (a.id) {
        const matches = ids.get(a.id) || [];
        matches.push(n);
        ids.set(a.id, matches);
      }
      if (n.tagName === "label" && a.for) {
        const all = labels.get(a.for) || [];
        all.push(n);
        labels.set(a.for, all);
      }
      if (n.sourceCodeLocation?.startTag) els.push({ n, a, group, hidden });
    }
    for (let j = (n.childNodes?.length || 0) - 1; j >= 0; j--)
      todo.push({ n: n.childNodes[j], group, hidden });
  }
  const cache = new Map();
  function text(n) {
    if (!n) return "";
    if (cache.has(n)) return cache.get(n);
    let words = [],
      queue = [n],
      len = 0;
    while (queue.length && len < 160) {
      let node = queue.pop();
      if (["script", "style", "template"].includes(node.tagName)) continue;
      const attr = attrs(node);
      if (node !== n && (attr["aria-hidden"] === "true" || "hidden" in attr))
        continue;
      const s = node.value?.trim() || attr.alt?.trim() || "";
      if (s) {
        words.push(s);
        len += s.length;
      }
      for (let i = (node.childNodes?.length || 0) - 1; i >= 0; i--)
        queue.push(node.childNodes[i]);
    }
    const result = words.join(" ").slice(0, 160);
    cache.set(n, result);
    return result;
  }
  for (const { n, a, group, hidden } of els) {
    if (hidden) continue;
    const t = n.tagName,
      l = n.sourceCodeLocation,
      typ = a.type?.toLowerCase();
    let control =
      native.has(t) &&
      (t !== "a" || "href" in a) &&
      !(
        ["input", "button", "select", "textarea"].includes(t) && "disabled" in a
      );
    let wrapper = null;
    for (let p = n.parentNode; p && control; p = p.parentNode) {
      if (p.tagName === "label") wrapper = p;
      if (
        p.tagName === "fieldset" &&
        p.attrs.some((x) => x.name === "disabled") &&
        ["button", "select", "textarea", "input"].includes(t)
      ) {
        let legend = p.childNodes.find((x) => x.tagName === "legend"),
          child = n;
        while (child.parentNode !== p) child = child.parentNode;
        if (child !== legend) control = false;
      }
    }
    function add(title, detail, attr, action, fill = null) {
      const loc = attr ? l.attrs?.[attr] : null;
      const edit =
        loc && action
          ? { start: loc.startOffset, end: loc.endOffset, action }
          : null;
      issues.push({
        title,
        detail,
        line: loc?.startLine || l.startLine,
        tag: t,
        edit,
        fill,
      });
    }
    if (
      t === "img" &&
      !("alt" in a) &&
      !["none", "presentation"].includes(a.role) &&
      a["aria-hidden"] !== "true" &&
      !a["aria-label"] &&
      !a["aria-labelledby"]
    )
      add(
        "Image needs a text alternative",
        "Describe the image’s purpose, or mark it decorative if it adds no information.",
        null,
        null,
        { attribute: "alt", offset: l.startOffset + 1 + t.length },
      );
    if (!control) {
      if (
        ["div", "span"].includes(t) &&
        a.onclick &&
        !a.onkeydown &&
        !a.onkeyup
      )
        add(
          "Click-only control",
          "Consider a native button so keyboard users can activate this control.",
          "onclick",
        );
      continue;
    }
    const ref = (a["aria-labelledby"] || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    const fromRefs = ref
      .map((id) => text(ids.get(id)?.[0]))
      .filter(Boolean)
      .join(" ");
    const name =
      fromRefs ||
      a["aria-label"]?.trim() ||
      (labels.get(a.id) || []).map(text).filter(Boolean).join(" ") ||
      text(wrapper) ||
      (["a", "button", "summary"].includes(t) && text(n)) ||
      (t === "input" &&
        ["submit", "reset", "button", "image"].includes(typ) &&
        (a.value || a.alt || (["submit", "reset"].includes(typ) && typ))) ||
      a.title?.trim() ||
      "";
    const tabindex = /^[+-]?\d+$/.test(a.tabindex?.trim())
      ? Number(a.tabindex)
      : 0;
    const step = {
      index: route.length,
      line: l.startLine,
      tag: t,
      label: name.slice(0, 72) || "Unnamed " + t,
      group,
      tabindex,
      blocked: [],
    };
    route.push(step);
    if (a.id && ids.get(a.id).length > 1)
      add(
        "Duplicate control ID",
        "Give each element a unique ID and update references to it.",
        "id",
      );
    if (ref.some((id) => !ids.has(id)))
      add(
        "Broken label reference",
        "An aria-labelledby value points to an ID missing from this document.",
        "aria-labelledby",
      );
    if (a["aria-hidden"] === "true")
      add(
        "Hidden from assistive technology",
        "Review aria-hidden on this interactive element.",
        "aria-hidden",
      );
    if (!group && tabindex < 0)
      add(
        "Skipped by Tab",
        "Confirm this control belongs in sequential navigation before removing the attribute.",
        "tabindex",
        "Remove tabindex",
      );
    if (tabindex > 0)
      add(
        "Custom focus order",
        "Positive tabindex moves this control ahead of the normal reading order.",
        "tabindex",
      );
    for (const attr of ["onkeydown", "onkeypress", "onkeyup"]) {
      const v = a[attr] || "";
      if (!/preventDefault\s*\(|return\s+false/i.test(v)) continue;
      const simple = v.match(
        /^\s*if\s*\(\s*event\.key\s*===?\s*(['"])(Enter| )\1\s*\)\s*event\.preventDefault\(\)\s*;?\s*$/,
      );
      const key = simple?.[2] === " " ? "Space" : simple?.[2];
      const eligible =
        !group && t === "button" && simple && attr === "onkeydown";
      if (eligible) step.blocked.push(key);
      add(
        eligible ? key + " activation blocked" : "Review key cancellation",
        eligible
          ? "This handler cancels native activation. Remove it and retest " +
              key +
              " on the original page."
          : "Inspect the handler before editing. A managed widget may have its own keyboard behavior.",
        attr,
        eligible ? "Remove " + attr : null,
      );
    }
    if (!name)
      add(
        "Check the accessible name",
        "Prefer visible text or a linked label. For an icon-only control, supply a concise name that describes its action.",
        null,
        null,
        "aria-label" in a || ref.length || group
          ? null
          : { attribute: "aria-label", offset: l.startOffset + 1 + t.length },
      );
  }
  issues.push(...hoverChecks(src, els));
  issues.sort((a, b) => a.line - b.line);
  return { controls: route.length, issues, route };
}
window.scanMarkup = inspect;
