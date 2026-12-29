"use strict";
const by = (id) => document.getElementById(id),
  list = by("list");
let order = [],
  results = [],
  run,
  active = false,
  keyTarget = null;
function screen(id) {
  for (const name of ["intro", "round", "choice", "done"])
    by(name).hidden = name !== id;
  active = id === "round";
  by("leave").hidden = id === "intro";
  if (id === "choice" || id === "done") by(id).querySelector("h2").focus();
}
function discard(restoreFocus = true) {
  order = [];
  results = [];
  run = null;
  keyTarget = null;
  by("role").selectedIndex = 0;
  by("begin").disabled = true;
  by("outcomes").replaceChildren();
  list.replaceChildren();
  by("result").value = "";
  by("status").textContent = "";
  by("response").textContent = "";
  screen("intro");
  if (restoreFocus) by("role").focus();
}
by("leave").onclick = () => discard();
by("role").onchange = () => (by("begin").disabled = !by("role").value);
by("begin").onclick = () => {
  order = Math.random() < 0.5 ? ["focus", "fixed"] : ["fixed", "focus"];
  round();
};
function round() {
  keyTarget = null;
  const mode = order[results.length];
  run = { mode, reverse: false, action: "Incomplete", focus: "No deletion" };
  by("stage").textContent =
    "VERSION " +
    (results.length ? "B" : "A") +
    " / " +
    (results.length + 1) +
    " OF 2";
  by("response").textContent = "";
  by("advance").textContent = "I couldn’t finish";
  list.dataset.mode = mode;
  list.replaceChildren();
  for (const name of ["Plan the route", "Book a desk", "Send the agenda"]) {
    const row = document.createElement("div"),
      label = document.createElement("label"),
      box = document.createElement("input"),
      del = document.createElement("button");
    box.type = "checkbox";
    label.append(box, name);
    del.textContent = "Delete";
    del.setAttribute("aria-label", "Delete " + name);
    del.onclick = (e) => {
      if (!active || run.action !== "Incomplete") return;
      const next = row.nextElementSibling || row.previousElementSibling;
      const keyboard =
        e.isTrusted && keyTarget === del && document.activeElement === del;
      row.remove();
      if (mode === "fixed") next.querySelector("input").focus();
      run.action =
        (name === "Book a desk" ? "Correct task" : "Wrong task") +
        (keyboard ? " · keyboard" : " · other activation");
      run.focus =
        document.activeElement === next.querySelector("input")
          ? "Neighbor focused"
          : "Focus left list";
      by("response").textContent =
        name + " deleted. Continue to finish this round.";
      by("advance").textContent = "Continue →";
      keyTarget = null;
    };
    row.append(label, del);
    list.append(row);
  }
  screen("round");
  by("start").focus();
}
by("start").onclick = () => by("start").focus();
document.addEventListener("pointerdown", () => (keyTarget = null), true);
window.addEventListener("blur", () => (keyTarget = null));
by("round").addEventListener("keydown", (e) => {
  keyTarget = null;
  if (
    !active ||
    !e.isTrusted ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    run.action !== "Incomplete"
  )
    return;
  if (
    e.key === "Tab" &&
    e.shiftKey &&
    (e.target === by("start") || list.contains(e.target))
  )
    run.reverse = true;
  if (e.key === "Enter" || e.key === " ") keyTarget = e.target;
});
by("round").addEventListener("keyup", () =>
  setTimeout(() => (keyTarget = null), 0),
);
by("advance").onclick = () => {
  if (!active) return;
  results.push(run);
  if (results.length < 2) round();
  else screen("choice");
};
for (const button of by("choice").querySelectorAll("button"))
  button.onclick = () => {
    const lines = results.map(
      (r, i) =>
        "Version " +
        (i ? "B" : "A") +
        " · " +
        (r.mode === "focus" ? "AI patch" : "Full repair") +
        " · " +
        r.action +
        " · " +
        (r.reverse ? "Shift+Tab used" : "No Shift+Tab") +
        " · " +
        r.focus,
    );
    by("outcomes").replaceChildren(
      ...lines.map((text) => {
        const p = document.createElement("p");
        p.textContent = text;
        return p;
      }),
    );
    by("result").value = [
      "BlindSpot comparison v1",
      by("role").value,
      ...lines,
      "Preference · " + button.textContent,
    ].join("\n");
    screen("done");
  };
by("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(by("result").value);
    by("status").textContent = "Copied";
  } catch {
    by("result").select();
    by("status").textContent = "Use your device’s copy command.";
  }
};
by("draft").onclick = () => {
  const url = new URL(
    "https://github.com/ishitark/blindspot-keyboard-lab/issues/new",
  );
  url.searchParams.set("title", "BlindSpot comparison feedback");
  url.searchParams.set("body", by("result").value);
  window.open(url.href, "_blank", "noopener,noreferrer");
};
discard(false);
