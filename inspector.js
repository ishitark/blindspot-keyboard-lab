import { parse } from "parse5";
const interactive = ["button", "input", "select", "textarea", "a", "summary"];
const managed = new Set([
  "tab",
  "tablist",
  "menu",
  "menubar",
  "toolbar",
  "grid",
  "tree",
  "listbox",
  "radiogroup",
  "menuitem",
  "option",
  "radio",
]);
function inspect(src) {
  const tree = parse(src, { sourceCodeLocationInfo: true }),
    els = [],
    ids = new Map(),
    labels = new Map(),
    issues = [];
  function walk(n, group = false, hidden = false) {
    const a = Object.fromEntries((n.attrs || []).map((o) => [o.name, o.value]));
    if (n.tagName) {
      group = group || managed.has(a.role);
      hidden = hidden || "hidden" in a || a.type === "hidden";
      if (a.id) ids.set(a.id, n);
      if (n.tagName === "label" && a.for) labels.set(a.for, n);
      if (n.sourceCodeLocation?.startTag) els.push({ n, a, group, hidden });
    }
    for (const child of n.childNodes || []) walk(child, group, hidden);
  }
  walk(tree);
  function content(n) {
    return (
      n?.value ||
      n?.attrs?.find((x) => x.name === "alt")?.value ||
      (n?.childNodes || []).map(content).join(" ")
    );
  }
  let controls = 0;
  for (const { n, a, group, hidden } of els) {
    if (hidden) continue;
    const t = n.tagName,
      l = n.sourceCodeLocation;
    const control =
      interactive.includes(t) &&
      (t !== "a" || "href" in a) &&
      !("disabled" in a);
    if (control) controls++;
    function add(title, detail, attr = null, action = "") {
      const loc = l.attrs?.[attr];
      issues.push({
        title,
        detail,
        line: l.startLine,
        tag: t,
        source: src.slice(l.startOffset, l.startTag.endOffset),
        edit: loc
          ? { start: loc.startOffset, end: loc.endOffset, action }
          : null,
      });
    }
    if (t === "img" && !("alt" in a))
      add(
        "Image needs a text alternative",
        'Describe meaningful images. Use alt="" only if decorative.',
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
          "Use a native button, or supply keyboard behavior and an accessible name.",
        );
      continue;
    }
    if (group) continue;
    if (a.tabindex === "-1")
      add(
        "Skipped by Tab",
        "Check whether this control is intentionally managed. Removing the attribute restores the default tab order.",
        "tabindex",
        "Remove tabindex",
      );
    if (Number(a.tabindex) > 0)
      add(
        "Custom focus order",
        "A positive tabindex can move focus away from reading order. Review the page sequence.",
      );
    for (const attr of ["onkeydown", "onkeypress", "onkeyup"]) {
      const v = a[attr] || "";
      if (!/preventDefault\s*\(|return\s+false/i.test(v)) continue;
      const simple = v.match(
        /^\s*if\s*\(\s*event\.key\s*===?\s*(['"])(Enter| )\1\s*\)\s*event\.preventDefault\(\)\s*;?\s*$/,
      );
      const key = simple?.[2] === " " ? "Space" : simple?.[2];
      const safe = t === "button" && simple && attr === "onkeydown";
      add(
        safe ? key + " activation blocked" : "Review key cancellation",
        safe
          ? "This inline handler cancels the browser’s default action. Remove it and try " +
              key +
              " again."
          : "This handler may suppress keyboard input. Inspect its other behavior before editing.",
        safe ? attr : null,
        "Remove " + attr,
      );
    }
    const labelled = (a["aria-labelledby"] || "")
      .split(/\s+/)
      .some((id) => content(ids.get(id)).trim());
    const name =
      a["aria-label"]?.trim() ||
      a.title?.trim() ||
      labelled ||
      content(labels.get(a.id)).trim() ||
      ((t === "button" || t === "a" || t === "summary") && content(n).trim()) ||
      (t === "input" &&
        ["submit", "reset", "button", "image"].includes(a.type) &&
        (a.value || a.alt || ["submit", "reset"].includes(a.type)));
    let parent = n.parentNode,
      wrapped = false;
    while (parent) {
      if (parent.tagName === "label" && content(parent).trim()) wrapped = true;
      parent = parent.parentNode;
    }
    if (!name && !wrapped)
      add(
        "Check the accessible name",
        "Give this control a descriptive name using visible text or an associated label.",
      );
  }
  return { controls, issues };
}
window.scanMarkup = inspect;
