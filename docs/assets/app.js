const $ = (id) => document.getElementById(id),
  txt = (id, v) => ($(id).textContent = v);
const example = `<!doctype html>
<html lang="en">
<title>Flight check-in</title>
<main>
  <h1>Your flight</h1>
  <label for="ref">Booking reference</label>
  <input id="ref">
  <button onkeydown="if(event.key==='Enter')event.preventDefault()">Check in</button>
  <button tabindex="-1">Manage booking</button>
  <img src="route.png">
</main>
</html>`;
const hoverExample = `<!doctype html>
<html lang="en">
<title>Team tasks</title>
<style>
  .task .remove { display: none; }
  .task:hover .remove { display: block; }
</style>
<main>
  <h1>Team tasks</h1>
  <div class="task">
    <label><input type="checkbox"> Book a desk</label>
    <button class="remove">Delete task</button>
  </div>
</main>
</html>`;
let own = false,
  filename = "",
  src = "",
  stack = [],
  audit,
  idx = 0,
  edited = false,
  blocked = false,
  confirmed = false,
  pending = "",
  trace = [];
let panel = "Code",
  routeIndex = 0,
  edits = [],
  initialCount = 0,
  fileGeneration = 0,
  uploaded = null;
const pageSize = 12;
const keyName = { click: "Click", enter: "Enter", space: "Space" };
function evidence() {
  $("historyRow").hidden = own || !trace.length;
  $("events").replaceChildren();
  for (const event of trace.slice(-6)) {
    const span = document.createElement("span");
    span.className = event.activated ? "" : "missed";
    span.textContent =
      keyName[event.key] +
      (event.activated ? " ✓" : " ×") +
      (event.version === "edited" ? " · after" : " · before");
    $("events").append(span);
  }
}
$("share").onclick = async () => {
  const summary =
    "BlindSpot · Flight check-in sample" +
    (confirmed ? " · Enter repair verified" : " · Session observations") +
    "\n" +
    trace
      .map(
        (t) =>
          t.version +
          " · " +
          keyName[t.key] +
          " · " +
          (t.activated ? "activated" : "blocked"),
      )
      .join("\n");
  try {
    await navigator.clipboard.writeText(summary);
    txt("message", "Session summary copied.");
  } catch {
    txt("message", summary);
  }
};
function showPanel(which) {
  panel = which;
  for (const [id, element] of [
    ["Code", "lines"],
    ["Route", "route"],
    ["Changes", "changes"],
  ]) {
    $(element).hidden = which !== id;
    $("show" + id).setAttribute("aria-pressed", id === which);
  }
  if (which === "Route") renderRoute();
  if (which === "Changes") {
    $("changes").replaceChildren();
    if (!edits.length) txt("changes", "No changes applied yet.");
    edits.forEach((edit, i) => {
      let p = document.createElement("p");
      p.textContent = i + 1 + ". Line " + edit.line + " · " + edit.action;
      $("changes").append(p);
    });
  }
}
for (const id of ["Code", "Route", "Changes"])
  $("show" + id).onclick = () => showPanel(id);
function renderRoute() {
  const route = audit.route;
  const order = route
    .filter((s) => s.tabindex >= 0)
    .sort((a, b) => (a.tabindex || Infinity) - (b.tabindex || Infinity));
  const skipped = route.filter((s) => s.tabindex < 0);
  routeIndex = Math.min(Math.max(0, routeIndex), Math.max(order.length - 1, 0));
  txt(
    "position",
    order.length
      ? "STOP " + (routeIndex + 1) + " OF " + order.length
      : "NO ESTIMATED STOPS",
  );
  $("prevStep").disabled = routeIndex === 0;
  $("nextStep").disabled = routeIndex >= order.length - 1;
  const current = order[routeIndex];
  const describe = (s) =>
    s.group
      ? "Managed widget · verify arrow keys"
      : s.tabindex < 0
        ? "Skipped by Tab"
        : s.blocked.length
          ? s.blocked.join(", ") + " cancelled"
          : s.tabindex > 0
            ? "Custom order"
            : "Standard order";
  txt(
    "stepDesc",
    current
      ? current.label + " · " + describe(current)
      : "No estimated keyboard stops in this excerpt.",
  );
  $("map").replaceChildren();
  const start = Math.max(0, routeIndex - 6);
  const visible = order.slice(start, start + 18);
  function add(s, i) {
    const row = document.createElement("div"),
      num = document.createElement("strong"),
      detail = document.createElement("div"),
      sub = document.createElement("small");
    row.setAttribute("role", "listitem");
    if (s === current) row.setAttribute("aria-current", "step");
    if (s.tabindex < 0 || s.blocked.length) row.className = "skipped";
    num.textContent = s.tabindex < 0 ? "–" : i + 1;
    detail.append(s.label, sub);
    sub.textContent = "L" + s.line + " · " + describe(s);
    row.append(num, detail);
    $("map").append(row);
  }
  visible.forEach((s, i) => add(s, i + start));
  skipped.slice(0, 25).forEach((s, i) => add(s, i));
  if (skipped.length > 25)
    $("map").append("Showing 25 of " + skipped.length + " excluded controls.");
  const active = $("map").querySelector("[aria-current]");
  if (active)
    $("map").scrollTop =
      active.getBoundingClientRect().top -
      $("map").getBoundingClientRect().top -
      70;
}
$("prevStep").onclick = () => {
  routeIndex--;
  renderRoute();
};
$("nextStep").onclick = () => {
  routeIndex++;
  renderRoute();
};
$("prev").onclick = () => {
  idx = Math.max(0, idx - (idx % pageSize) - pageSize);
  inspect();
  $("choices").firstChild?.focus();
};
$("next").onclick = () => {
  idx = Math.min(audit.issues.length - 1, idx - (idx % pageSize) + pageSize);
  inspect();
  $("choices").firstChild?.focus();
};
function fillChange() {
  const item = audit.issues[idx];
  if (!item?.fill) return null;
  const decorative = item.fill.attribute === "alt" && $("decorative").checked;
  const val = decorative ? "" : $("replacement").value.trim();
  const encoded = val
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  const addition = " " + item.fill.attribute + '="' + encoded + '"';
  $("fix").disabled = !val && !decorative;
  $("replacement").disabled = decorative;
  diff(["− <" + item.tag + " …>", "+ <" + item.tag + addition + " …>"]);
  return {
    start: item.fill.offset,
    end: item.fill.offset,
    addition,
    action: decorative ? "Marked decorative" : "Added " + item.fill.attribute,
  };
}
$("replacement").oninput = fillChange;
$("decorative").onchange = fillChange;
function diff(lines) {
  $("diff").replaceChildren();
  for (const part of lines) {
    const el = document.createElement("span");
    el.textContent = part;
    $("diff").append(el);
  }
}
function view(isOwn) {
  own = isOwn;
  evidence();
  $("fix").disabled = false;
  $("pages").hidden = $("fill").hidden = true;
  for (const id of ["demo", "signals"]) $(id).hidden = own;
  for (const id of ["source", "choices"]) $(id).hidden = !own;
  $("sample").setAttribute("aria-pressed", !own);
  $("mine").setAttribute("aria-pressed", own);
  txt("previewTitle", own ? "Source preview" : "Live preview");
  txt("type", own ? "STATIC MARKUP" : "INTERACTIVE SAMPLE");
  $("message").textContent = "";
  $("pill").className = "pill";
  $("bothWays").hidden = true;
  txt("language", "HTML");
  $("fix").hidden = false;
  $("diffbox").hidden = false;
  if (own) return inspect();
  $("save").hidden = true;
  $("undo").hidden = !edited;
  txt(
    "summary",
    confirmed ? "1 VERIFIED" : edited ? "RETEST NEEDED" : "1 BLOCKER",
  );
  txt(
    "pill",
    confirmed ? "✓ Verified" : edited ? "Awaiting input" : "Keyboard blocker",
  );
  if (confirmed) $("pill").classList.add("pass");
  txt("line", "BUTTON · ENTER");
  txt(
    "issue",
    confirmed
      ? "Enter now works"
      : edited
        ? "Test the change"
        : "Enter can’t start check-in",
  );
  txt(
    "desc",
    confirmed
      ? "You reproduced the failure and activated the same button with Enter after the change."
      : edited
        ? "Focus Check in and press Enter. The result will update from your actual input."
        : "An inline handler cancels Enter. A mouse click still works, so a click-only test misses the problem.",
  );
  txt("diffTitle", edited ? "Applied to this sample" : "Proposed change");
  diff([
    "− onkeydown=\"if(event.key==='Enter')event.preventDefault()\"",
    "+ <button>Check in</button>",
  ]);
  txt(
    "fix",
    confirmed
      ? "Download test report ↓"
      : edited
        ? "Focus Check in →"
        : "Apply fix & retest →",
  );
  txt(
    "message",
    confirmed
      ? "Observed in this session. No booking was made."
      : edited
        ? "Press Enter on the check-in button."
        : "The fix only changes this interactive sample.",
  );
  if (edited && !confirmed && $("enterState").textContent.includes("Passed")) {
    txt("issue", "Enter works on the edited sample");
    txt("summary", "EDITED ONLY");
    txt("pill", "Passed after edit");
    txt("message", "Undo to test the original before comparing.");
    txt("fix", "Download test report ↓");
  }
}
function reset() {
  edited = blocked = confirmed = false;
  $("receipt").hidden = true;
  $("check").classList.remove("done");
  pending = "";
  trace = [];
  for (const key of ["click", "enter", "space"]) {
    const el = $(key + "State");
    el.textContent =
      "Try " +
      (key === "click" ? "click" : key === "enter" ? "Enter" : "Space");
    el.className = "";
  }
  txt("live", "Click Check in, then press Enter on the same button.");
  view(false);
}
function record(k, ok) {
  trace.push({
    key: k,
    version: edited ? "edited" : "original",
    activated: ok,
  });
  evidence();
  if (!confirmed) $("receipt").hidden = !(ok && edited && k === "enter");
  $("check").classList.toggle("done", !$("receipt").hidden);
  const el = $(k + "State");
  el.textContent = ok ? "✓ Passed" : "× Blocked";
  el.className = ok ? "pass" : "fail";
  if (!ok) {
    blocked = true;
    txt("live", "Enter was blocked. Apply the fix, then press Enter again.");
    txt("message", "Failure reproduced · Enter did not activate the button.");
    return;
  }
  if (edited && k === "enter") {
    confirmed = blocked;
    view(false);
    txt(
      "live",
      confirmed
        ? "Confirmed · Enter was blocked before and now works."
        : "Enter works on the edited sample. Undo to reproduce the original failure.",
    );
  } else
    txt(
      "live",
      confirmed
        ? "Check-in confirmed. Your session report is ready."
        : k === "click"
          ? "Click worked. Now press Enter."
          : "Space worked. Try Enter on the same button.",
    );
}
$("check").onkeydown = (e) => {
  if (!["Enter", " "].includes(e.key)) return;
  if (e.repeat) {
    e.preventDefault();
    return;
  }
  pending = e.key === " " ? "space" : "enter";
  if (!edited && pending === "enter") {
    e.preventDefault();
    record("enter", false);
    pending = "";
  }
};
$("check").onblur = $("check").onpointerdown = () => (pending = "");
$("check").onclick = () => {
  record(pending || "click", true);
  pending = "";
  $("check").focus();
};
function download(name, content, type) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
function exportReport() {
  download(
    "blindspot-report.json",
    JSON.stringify(
      own
        ? {
            scope: "Static HTML review only",
            controls: audit.controls,
            changes: stack.length,
            initialFlags: initialCount,
            editHistory: edits,
            estimatedStops: audit.route.filter((r) => r.tabindex >= 0).length,
            findings: audit.issues.map(({ title, detail, line, tag }) => ({
              title,
              detail,
              line,
              tag,
            })),
          }
        : { scope: "Interactive check-in sample", confirmed, trace },
      null,
      2,
    ),
    "application/json",
  );
}
function inspect() {
  audit = scanMarkup(src);
  const issues = audit.issues;
  idx = Math.min(idx, Math.max(0, issues.length - 1));
  const item = issues[idx];
  $("bothWays").hidden = !item?.visibleEdit;
  $("alwaysShow").checked = false;
  txt("language", item?.tag === "style" ? "CSS" : "HTML");
  txt("filename", filename);
  txt("summary", audit.controls + " CONTROLS · " + issues.length + " FLAGS");
  txt("line", item ? "LINE " + item.line : "STATIC CHECK");
  txt(
    "pill",
    item
      ? item.edit
        ? "Edit available"
        : "Manual review"
      : "No matching flags",
  );
  txt("issue", item?.title || "No rule matched");
  txt(
    "desc",
    item?.detail ||
      "This limited scan cannot verify runtime behavior. Run the local keyboard checks before shipping.",
  );
  $("lines").replaceChildren();
  const lines = src.split(/\r\n?|\n/),
    start = Math.max(0, (item?.line || 1) - 10);
  for (let n = start; n < Math.min(lines.length, start + 100); n++) {
    const span = document.createElement("span");
    span.textContent = n + 1 + "   " + lines[n];
    if (n + 1 === item?.line) span.className = "hot";
    $("lines").append(span);
  }
  $("lines").scrollTop = 0;
  const hot = $("lines").querySelector(".hot");
  if (hot)
    $("lines").scrollTop =
      hot.getBoundingClientRect().top -
      $("lines").getBoundingClientRect().top -
      70;
  $("choices").replaceChildren();
  const first = idx - (idx % pageSize);
  $("pages").hidden = issues.length <= pageSize;
  txt(
    "pageTitle",
    first +
      1 +
      "–" +
      Math.min(first + pageSize, issues.length) +
      " OF " +
      issues.length,
  );
  $("prev").disabled = first === 0;
  $("next").disabled = first + pageSize >= issues.length;
  const lastScroll = $("choices").scrollTop;
  issues.slice(first, first + pageSize).forEach((r, position) => {
    const i = first + position;
    let b = document.createElement("button");
    b.textContent = "L" + r.line + " · " + r.title;
    b.setAttribute("aria-pressed", i === idx);
    b.onclick = () => {
      idx = i;
      inspect();
      $("choices").children[position].focus({ preventScroll: true });
    };
    $("choices").append(b);
  });
  $("choices").scrollTop = lastScroll;
  $("fill").hidden = !item?.fill;
  $("fix").disabled = false;
  $("diffbox").hidden = $("fix").hidden = !item?.edit && !item?.fill;
  if (item?.fill) {
    const alt = item.fill.attribute === "alt";
    txt("fieldTitle", alt ? "Describe the image" : "Name the control");
    $("decorativeField").hidden = !alt;
    $("decorative").checked = false;
    $("replacement").value = "";
    txt("diffTitle", "Your proposed change");
    txt("fix", "Apply & rescan →");
    fillChange();
  }
  txt("showChanges", "Edits (" + edits.length + ")");
  showPanel(panel);
  $("undo").hidden = !stack.length;
  $("save").hidden = !stack.length;
  if (item?.edit) {
    txt("diffTitle", "Proposed change");
    previewEdit(item);
    txt("fix", "Apply & rescan →");
  }
  txt(
    "message",
    (stack.length ? stack.length + " edit(s) in your copy. " : "") +
      (initialCount > 0
        ? initialCount + " → " + issues.length + " flags. "
        : "") +
      "Static checks only. The saved HTML retains any original scripts.",
  );
}
function chosenEdit(item) {
  return item?.visibleEdit && $("alwaysShow").checked
    ? item.visibleEdit
    : item?.edit;
}
function previewEdit(item) {
  const { start, end, action, addition } = chosenEdit(item);
  diff([
    "− " + src.slice(start, end),
    "+ " + (addition || action + " from <" + item.tag + ">"),
  ]);
}
$("alwaysShow").onchange = () => previewEdit(audit.issues[idx]);
function apply() {
  if (own) {
    const item = audit.issues[idx];
    const edit = chosenEdit(item) || fillChange();
    if (!edit) return;
    if (stack.length >= 30) {
      txt(
        "message",
        "Download your copy and reopen it before making more edits.",
      );
      return;
    }
    stack.push(src);
    edits.push({ line: item.line, action: edit.action });
    src =
      src.slice(0, edit.start) + (edit.addition || "") + src.slice(edit.end);
    inspect();
    if ($("fix").hidden) $("undo").focus();
    else if (!$("fill").hidden) $("replacement").focus();
    return;
  }
  if (confirmed || (edited && $("enterState").textContent.includes("Passed")))
    return exportReport();
  if (!edited) {
    edited = true;
    for (const k of ["click", "space"]) {
      txt(k + "State", "Retest");
      $(k + "State").className = "";
    }
    view(false);
    txt("enterState", "Retest");
    $("enterState").className = "";
    txt("live", "Ready to retest. Press Enter now.");
  }
  $("check").focus();
}
$("fix").onclick = apply;
$("undo").onclick = () => {
  if (own) {
    src = stack.pop();
    edits.pop();
    inspect();
  } else reset();
};
$("restart").onclick = () => {
  if (own) {
    src = stack[0] ?? src;
    stack = [];
    edits = [];
    routeIndex = 0;
    idx = 0;
    inspect();
  } else reset();
};
$("sample").onclick = () => view(false);
$("mine").onclick = () => (src ? view(true) : $("modal").showModal());
$("open").onclick = $("replace").onclick = () => $("modal").showModal();
$("close").onclick = () => $("modal").close();
$("export").onclick = exportReport;
$("save").onclick = () => download("reviewed.html", src, "text/html");
let name = "";
function clearFile() {
  fileGeneration++;
  uploaded = null;
  $("file").value = "";
  $("loader").querySelector(".primary").disabled = false;
  txt("error", "");
  name = "";
}
$("example").onclick = () => {
  clearFile();
  $("input").value = example;
};
$("input").oninput = clearFile;
async function load(f) {
  if (!f) return;
  const generation = ++fileGeneration;
  uploaded = null;
  name = "";
  $("input").value = "";
  if (f.size > 500000 || !/[.]html?$/i.test(f.name)) {
    txt("error", "Choose an HTML file up to 500 KB.");
    $("file").value = "";
    return;
  }
  $("loader").querySelector(".primary").disabled = true;
  try {
    const raw = new TextDecoder("utf-8", {
      fatal: true,
      ignoreBOM: true,
    }).decode(await f.arrayBuffer());
    if (generation !== fileGeneration) return;
    name = f.name;
    uploaded = raw;
    $("input").value = raw;
    txt("error", "");
  } catch {
    if (generation === fileGeneration)
      txt(
        "error",
        "Could not decode the file. Save it as UTF-8 and try again.",
      );
  } finally {
    if (generation === fileGeneration)
      $("loader").querySelector(".primary").disabled = false;
  }
}
$("file").onchange = (e) => load(e.target.files[0]);
$("modal").ondragover = (e) => e.preventDefault();
$("modal").ondrop = (e) => {
  e.preventDefault();
  load(e.dataTransfer.files[0]);
};
$("loader").onsubmit = (e) => {
  e.preventDefault();
  const input = uploaded ?? $("input").value;
  if (!input.trim() || new Blob([input]).size > 500000)
    return txt("error", "Enter HTML up to 500 KB.");
  try {
    initialCount = scanMarkup(input).issues.length;
  } catch {
    return txt("error", "This document is too complex. Try a shorter extract.");
  }
  filename = name || "pasted.html";
  edits = [];
  routeIndex = 0;
  panel = "Code";
  src = input;
  stack = [];
  idx = 0;
  view(true);
  $("modal").close();
  $("replace").focus();
};
view(false);
function reportForPrint() {
  const paper = $("paper");
  paper.replaceChildren();
  function put(tag, content) {
    const el = document.createElement(tag);
    el.textContent = content;
    paper.append(el);
  }
  put("small", "BLINDSPOT  /  " + new Date().toISOString().slice(0, 10));
  put("h1", own ? "HTML accessibility review" : "Keyboard check-in report");
  if (own) {
    put(
      "h2",
      initialCount + " initial flags → " + audit.issues.length + " remaining",
    );
    put(
      "p",
      audit.controls +
        " controls inspected. This report contains no submitted markup, filenames or control labels. Static flags require a browser check.",
    );
    if (edits.length) {
      put("h2", "Applied changes");
      edits.forEach((e) => put("p", "Line " + e.line + " · " + e.action));
    }
    if (audit.issues.length) put("h2", "Open findings");
    audit.issues.forEach((r) =>
      put("p", "Line " + r.line + " · " + r.title + ". " + r.detail),
    );
  } else {
    put(
      "h2",
      confirmed
        ? "Confirmed · Enter was blocked and then activated"
        : "Paired keyboard result not yet confirmed",
    );
    put(
      "p",
      "Interactive example. This is a record of local actions on the sample, not an airline transaction.",
    );
    trace.forEach((t, i) =>
      put(
        "p",
        i +
          1 +
          ". " +
          t.version +
          " · " +
          keyName[t.key] +
          " · " +
          (t.activated ? "Activated" : "Blocked"),
      ),
    );
  }
  put("p", "BlindSpot · ishitark.github.io/blindspot-keyboard-lab/");
}
window.addEventListener("beforeprint", reportForPrint);
$("print").onclick = () => {
  reportForPrint();
  window.print();
};
function loadHoverExample() {
  clearFile();
  name = "hover-example.html";
  $("input").value = hoverExample;
}
$("hoverExample").onclick = loadHoverExample;
if (location.hash === "#hover") {
  loadHoverExample();
  $("modal").showModal();
  $("loader").requestSubmit();
}
