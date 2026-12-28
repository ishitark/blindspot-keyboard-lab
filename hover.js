import parseCSS from "postcss/lib/parse";
// A conservative, source-preserving check. Only compare top-level display declarations.
// Never execute HTML or CSS and never dereference @import, url() or linked files.
const clean = (s) => s.trim().replace(/\s+/g, " ");
function matches(node, token) {
  const [tag, ...classes] = token.split(".");
  if (!node?.tagName || (tag && node.tagName !== tag)) return false;
  const actual = new Set(
    (node.attrs?.find((a) => a.name === "class")?.value || "").split(/\s+/),
  );
  return classes.every((c) => actual.has(c));
}
function ancestors(node, prefix) {
  for (let i = prefix.length - 1; i >= 0; i--) {
    while (node && !matches(node, prefix[i])) node = node.parentNode;
    if (!node) return false;
    node = node.parentNode;
  }
  return true;
}
function hasPath(nodes, selector) {
  const [before, after] = selector.split(":hover ");
  const tokens = before.split(" "),
    parent = tokens.pop();
  const targets = after.split(" "),
    last = targets.pop();
  const rows = new Map();
  for (const entry of nodes) {
    if (entry.hidden || entry.group || "disabled" in entry.a) continue;
    const tag = entry.n.tagName;
    if (
      !["button", "a", "input", "summary", "textarea", "select"].includes(
        tag,
      ) ||
      (tag === "a" && !entry.a.href)
    )
      continue;
    let row = entry.n.parentNode;
    while (row && !matches(row, parent)) row = row.parentNode;
    if (!row || !ancestors(row.parentNode, tokens)) continue;
    if (!rows.has(row)) rows.set(row, { trigger: false, target: false });
    const item = rows.get(row);
    if (Number(entry.a.tabindex) < 0) continue;
    if (matches(entry.n, last) && ancestors(entry.n.parentNode, targets)) {
      item.target = true;
      if (!item.trigger) return false;
    } else item.trigger = true;
  }
  return [...rows.values()].some((s) => s.trigger && s.target);
}
export function hoverChecks(src, nodes) {
  const flags = [];
  const styles = nodes.filter(
    (e) =>
      e.n.tagName === "style" &&
      !e.a.media &&
      (!e.a.type || e.a.type === "text/css"),
  );
  const all = [];
  for (const { n } of styles) {
    const location = n.sourceCodeLocation;
    if (!location.endTag) continue;
    const offset = location.startTag.endOffset,
      css = src.slice(offset, location.endTag.startOffset);
    let ast;
    try {
      ast = parseCSS(css, { from: undefined });
    } catch {
      flags.push({
        tag: "style",
        line: location.startLine,
        title: "CSS could not be parsed",
        detail: "Review this stylesheet manually. No edits were applied.",
      });
      continue;
    }
    for (const rule of ast.nodes) {
      if (rule.type !== "rule" || !rule.selector) continue;
      const display = rule.nodes
        .filter((d) => d.type === "decl" && d.prop.toLowerCase() === "display")
        .at(-1);
      if (!display) continue;
      all.push({
        selector: clean(rule.selector),
        original: rule.selector,
        display: display.value.trim().toLowerCase(),
        start: offset + rule.source.start.offset,
        line: location.startTag.endLine + rule.source.start.line - 1,
        important: display.important,
        only: rule.nodes.length === 1 && !display.important,
      });
    }
  }
  const hidden = new Set(
    all.filter((x) => x.display === "none").map((x) => x.selector),
  );
  const visible = new Set(
    all
      .filter((x) => x.display !== "none")
      .flatMap((x) => x.selector.split(",").map(clean)),
  );
  for (const row of all) {
    if (!/^[.\w-]+(?: [\w.-]+)*:hover [\w.-]+(?: [\w.-]+)*$/.test(row.selector))
      continue;
    if (
      ![
        "block",
        "inline",
        "inline-block",
        "flex",
        "inline-flex",
        "grid",
      ].includes(row.display)
    )
      continue;
    const base = row.selector.replace(":hover", ""),
      focus = row.selector.replace(":hover", ":focus-within");
    if (!hidden.has(base) || visible.has(focus) || visible.has(base)) continue;
    const ready =
      row.only &&
      src.slice(row.start, row.start + row.original.length) === row.original &&
      flags.length < 100 &&
      hasPath(nodes, row.selector);
    const edit = ready
      ? {
          start: row.start,
          end: row.start + row.original.length,
          addition: row.original + ",\n" + focus,
          action: "Add :focus-within alongside :hover",
        }
      : null;
    flags.push({
      tag: "style",
      line: row.line,
      title: "Action appears only on hover",
      detail: ready
        ? "This change helps forward Tab. Shift+Tab can still skip the action when entering from below. For both directions, consider keeping it visible. Test focus after activation."
        : "This display rule has no matching focus rule. Check that focus can first enter the row. Keep the action visible if the row has no other focus target.",
      visibleEdit:
        ready &&
        all
          .filter((x) => x.selector === base)
          .every((x) => !x.important && x.start < row.start)
          ? {
              ...edit,
              addition: base,
              action: "Keep the action visible in both directions",
            }
          : null,
      edit,
    });
  }
  return flags;
}
