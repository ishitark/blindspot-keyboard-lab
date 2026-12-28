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
  for (const id of ["demo", "signals"]) $(id).hidden = own;
  for (const id of ["source", "choices"]) $(id).hidden = !own;
  $("sample").setAttribute("aria-pressed", !own);
  $("mine").setAttribute("aria-pressed", own);
  txt("previewTitle", own ? "Source preview" : "Live preview");
  txt("type", own ? "STATIC MARKUP" : "INTERACTIVE SAMPLE");
  $("message").textContent = "";
  $("pill").className = "pill";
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
      k === "click"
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
  issues.slice(0, 100).forEach((r, i) => {
    let b = document.createElement("button");
    b.textContent = "L" + r.line + " · " + r.title;
    b.setAttribute("aria-pressed", i === idx);
    b.onclick = () => {
      idx = i;
      inspect();
      $("choices").children[i].focus({ preventScroll: true });
    };
    $("choices").append(b);
  });
  $("diffbox").hidden = !item?.edit;
  $("fix").hidden = !item?.edit;
  $("undo").hidden = !stack.length;
  $("save").hidden = !stack.length;
  if (item?.edit) {
    txt("diffTitle", "Proposed change");
    const { start, end, action } = item.edit;
    diff([
      "− " + src.slice(start, end),
      "+ " + action + " from <" + item.tag + ">",
    ]);
    txt("fix", "Apply & rescan →");
  }
  txt(
    "message",
    (stack.length ? stack.length + " edit(s) in your copy. " : "") +
      (issues.length > 100 ? "Showing the first 100 findings. " : "") +
      "Static checks only. Review edits before use.",
  );
}
function apply() {
  if (own) {
    const edit = audit.issues[idx]?.edit;
    if (!edit) return;
    if (stack.length >= 30) {
      txt(
        "message",
        "Download your copy and reopen it before making more edits.",
      );
      return;
    }
    stack.push(src);
    src = src.slice(0, edit.start) + src.slice(edit.end);
    inspect();
    if ($("fix").hidden) $("undo").focus();
    return;
  }
  if (confirmed || (edited && $("enterState").textContent.includes("Passed")))
    return exportReport();
  if (!edited) {
    edited = true;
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
    inspect();
  } else reset();
};
$("restart").onclick = () => {
  if (own) {
    src = stack[0] ?? src;
    stack = [];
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
$("example").onclick = () => {
  $("input").value = example;
  name = "example.html";
  txt("error", "");
};
$("input").oninput = () => {
  name = "";
  $("file").value = "";
};
async function load(f) {
  if (!f) return;
  if (f.size > 500000 || !/[.]html?$/i.test(f.name)) {
    txt("error", "Choose an HTML file up to 500 KB.");
    $("input").value = "";
    return;
  }
  name = f.name;
  $("input").value = await f.text();
  txt("error", "");
}
$("file").onchange = (e) => load(e.target.files[0]);
$("modal").ondragover = (e) => e.preventDefault();
$("modal").ondrop = (e) => {
  e.preventDefault();
  load(e.dataTransfer.files[0]);
};
$("loader").onsubmit = (e) => {
  e.preventDefault();
  const input = $("input").value;
  if (!input.trim() || new Blob([input]).size > 500000)
    return txt("error", "Enter HTML up to 500 KB.");
  try {
    scanMarkup(input);
  } catch {
    return txt("error", "This document is too complex. Try a shorter extract.");
  }
  filename = name || "pasted.html";
  src = input;
  stack = [];
  idx = 0;
  view(true);
  $("modal").close();
  $("replace").focus();
};
view(false);
