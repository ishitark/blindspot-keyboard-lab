function openLegacyInspector() {
  if (location.hash === "#hover") location.replace("workspace.html#hover");
}
window.addEventListener("hashchange", openLegacyInspector);
openLegacyInspector();
const get = (id) => document.getElementById(id);
const names = ["Plan the route", "Book a desk", "Send the agenda"];
let mode = "focus",
  timer,
  active = false,
  history = [];
const list = get("list");
let reverseFrom = null,
  pathIndex = -1,
  activation = null;
const steps = [
  "Delete · Send the agenda",
  "Checkbox · Send the agenda",
  "Delete · Book a desk",
];
function cancelPath() {
  reverseFrom = null;
  pathIndex = -1;
  activation = null;
}
document.addEventListener("pointerdown", cancelPath, true);
window.addEventListener("blur", cancelPath);
document.addEventListener(
  "keydown",
  (e) => {
    if (e.key === "Shift") return;
    const from = e.target;
    reverseFrom = null;
    activation = null;
    if (!e.isTrusted || e.altKey || e.ctrlKey || e.metaKey) {
      cancelPath();
      return;
    }
    if (
      e.key === "Tab" &&
      e.shiftKey &&
      (from === get("start") || list.contains(from))
    ) {
      reverseFrom = from;
      if (from === get("start") && list.children.length === 3) {
        pathIndex = 0;
        if (mode === "fixed") {
          outcome("repaired", "Reverse attempt incomplete");
          outcome("landing", initial[2]);
        } else if (mode === "focus")
          outcome("observed", "Reverse attempt incomplete");
      }
      return;
    }
    if (
      (e.key === "Enter" || e.key === " ") &&
      mode === "fixed" &&
      pathIndex === 3 &&
      from.dataset.step === steps[2]
    ) {
      activation = from;
      return;
    }
    cancelPath();
  },
  true,
);
document.addEventListener("keyup", (e) => {
  if (e.key === "Tab") reverseFrom = null;
  if (e.key === "Enter" || e.key === " ")
    setTimeout(() => {
      activation = null;
    }, 0);
});
function report() {
  get("receiptText").value = [
    "BlindSpot · challenge v1",
    ...["observed", "repaired", "landing"].map(
      (id) =>
        get(id).previousElementSibling.textContent +
        " — " +
        get(id).textContent,
    ),
    ...["experience", "difficulty", "intent"].map(
      (id) =>
        get(id).parentElement.firstChild.textContent.trim() +
        " " +
        get(id).value,
    ),
  ].join("\n");
  get("copyStatus").textContent = "";
}
const initial = ["observed", "repaired", "landing"].map(
  (id) => get(id).textContent,
);
function outcome(id, text) {
  get(id).textContent = text;
  get(id).classList.add("recorded");
  report();
}
get("clearRun").onclick = () => {
  ["observed", "repaired", "landing"].forEach((id, i) => {
    get(id).textContent = initial[i];
    get(id).classList.remove("recorded");
  });
  document
    .querySelectorAll(".answers select")
    .forEach((s) => (s.selectedIndex = 0));
  render("focus");
  report();
  get("copyStatus").textContent = "Cleared";
};
get("review").onchange = report;
get("copyRun").onclick = async () => {
  try {
    await navigator.clipboard.writeText(get("receiptText").value);
    get("copyStatus").textContent = "Copied";
  } catch {
    get("receiptText").select();
    get("copyStatus").textContent = "Use your device’s copy command.";
  }
};
get("issueRun").onclick = () => {
  const url = new URL(
    "https://github.com/ishitark/blindspot-keyboard-lab/issues/new",
  );
  url.searchParams.set("title", "Keyboard challenge feedback");
  url.searchParams.set(
    "body",
    get("receiptText").value +
      "\n\nWhat I expected and what happened (optional)\n",
  );
  window.open(url.href, "_blank", "noopener,noreferrer");
};
report();
function stopPreview() {
  document.querySelector(".guide")?.classList.remove("guide");
  clearInterval(timer);
  timer = null;
  get("preview").textContent = "▶   Replay reverse path";
}
function show(lines) {
  get("timeline").replaceChildren(
    ...lines.slice(-5).map(([label, state], i) => {
      const div = document.createElement("div"),
        number = document.createElement("span");
      number.textContent = String(i + 1).padStart(2, "0");
      div.className = state || "";
      div.append(number, label);
      return div;
    }),
  );
}
function routes() {
  const fixed = mode === "fixed";
  return [
    ["Start below the list"],
    ...(fixed ? [["Delete · Send the agenda"]] : []),
    ["Checkbox · Send the agenda"],
    [fixed ? "Delete · Book a desk" : "Checkbox · Book a desk"],
    fixed
      ? ["Target reached · Enter deletes it", "hit"]
      : ["Delete skipped · Try full repair", "miss"],
  ];
}
function render(choice) {
  cancelPath();
  stopPreview();
  mode = choice;
  active = false;
  history = [];
  list.dataset.mode = mode;
  document
    .querySelectorAll(".modes button")
    .forEach((b) => b.setAttribute("aria-pressed", b.dataset.mode === mode));
  get("upgrade").textContent =
    mode === "fixed" ? "Compare AI patch →" : "Try full repair →";
  get("kind").textContent = "Guided preview";
  get("notice").textContent = "";
  get("note").textContent = {
    original: "Delete appears only on pointer hover.",
    focus: "The AI patch shows Delete only after focus enters a row.",
    fixed: "Delete stays visible. Removing a task moves focus to a neighbor.",
  }[mode];
  list.replaceChildren();
  for (const name of names) {
    const row = document.createElement("div"),
      label = document.createElement("label"),
      box = document.createElement("input"),
      del = document.createElement("button");
    box.type = "checkbox";
    box.dataset.step = "Checkbox · " + name;
    label.append(box, name);
    del.textContent = "Delete";
    del.setAttribute("aria-label", "Delete " + name);
    del.dataset.step = "Delete · " + name;
    if (name === names[1]) row.className = "target";
    del.onclick = (event) => {
      const verified =
        event.isTrusted && activation === del && document.activeElement === del;
      cancelPath();
      stopPreview();
      const neighbor = row.nextElementSibling || row.previousElementSibling;
      row.remove();
      const success = name === names[1] && list.children.length === 2;
      const message = success
        ? "Book a desk deleted. Both other tasks remain."
        : name + " deleted. Reset to retry.";
      get("notice").textContent = message;
      if (mode === "fixed")
        (neighbor?.querySelector("input") || get("start")).focus();
      else if (document.activeElement === document.body)
        get("notice").textContent += " Focus left the list.";
      if (verified && success) {
        outcome("repaired", "Reached and deleted by keyboard");
        outcome(
          "landing",
          document.activeElement === neighbor?.querySelector("input")
            ? "Next checkbox focused"
            : "Focus did not reach the next checkbox",
        );
      }
      get("kind").textContent = "Live interaction";
      history.push([message, success ? "hit" : "miss"]);
      show(history);
    };
    row.append(label, del);
    list.append(row);
  }
  show(routes());
}
document
  .querySelectorAll(".modes button")
  .forEach((b) => (b.onclick = () => render(b.dataset.mode)));
get("reset").onclick = () => render(mode);
get("upgrade").onclick = () => {
  render(mode === "fixed" ? "focus" : "fixed");
  get("start").focus();
};
get("start").onfocus = () => {
  stopPreview();
  active = true;
  history = [["Start below the list"]];
  show(history);
  get("kind").textContent = "Live focus";
};
get("start").onclick = () => {
  get("start").focus();
  get("notice").textContent =
    "Move the pointer off the list. Press Shift+Tab repeatedly to reach Delete.";
};
list.addEventListener("focusin", (e) => {
  stopPreview();
  get("kind").textContent = "Live focus";
  if (!active) {
    active = true;
    history = [];
  }
  const key = e.target.dataset.step;
  const reverse = reverseFrom && e.relatedTarget === reverseFrom;
  reverseFrom = null;
  if (reverse && list.children.length === 3 && pathIndex >= 0) {
    if (mode === "fixed" && key === steps[pathIndex]) {
      if (++pathIndex === 3)
        outcome("repaired", "Reached Delete with Shift+Tab");
    } else if (mode === "focus" && pathIndex === 0 && key === steps[1])
      pathIndex = 1;
    else if (
      mode === "focus" &&
      pathIndex === 1 &&
      key === "Checkbox · Book a desk"
    ) {
      outcome("observed", "Shift+Tab skipped Delete");
      pathIndex = -1;
    } else {
      if (mode === "focus" && key === steps[2])
        outcome("observed", "Delete reached on alternate path");
      pathIndex = -1;
    }
  } else pathIndex = -1;
  history.push([key, key === "Delete · Book a desk" ? "hit" : ""]);
  if (
    reverse &&
    key === "Checkbox · Book a desk" &&
    history.at(-2)?.[0] === "Checkbox · Send the agenda" &&
    mode !== "fixed"
  ) {
    history.push(["Delete skipped on entry", "miss"]);
    get("notice").textContent = "Shift+Tab skipped Delete. Try full repair.";
  }
  show(history);
});
// Preview uses a fixed demonstration independent of native key events.
get("preview").onclick = () => {
  if (timer) {
    stopPreview();
    return;
  }
  render(mode);
  const lines = routes();
  let i = 1;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    show(lines);
    get("notice").textContent = lines.at(-1)[0];
    return;
  }
  get("start").classList.add("guide");
  show(lines.slice(0, 1));
  get("preview").textContent = "Stop preview";
  timer = setInterval(() => {
    document.querySelector(".guide")?.classList.remove("guide");
    show(lines.slice(0, ++i));
    Array.from(list.querySelectorAll("[data-step]"))
      .find((node) => node.dataset.step === lines[i - 1][0])
      ?.classList.add("guide");
    if (i === lines.length) {
      stopPreview();
      get("notice").textContent = lines.at(-1)[0];
    }
  }, 920);
};
render(mode);
