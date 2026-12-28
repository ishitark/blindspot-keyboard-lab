const el = (id) => document.getElementById(id);
let framework = "javascript-es5",
  step = 3,
  timer;
const names = ["New task field", "Toggle all", "Task checkbox"];
const explain = [
  "The same task has been created in both builds. Focus starts in the new task field.",
  "The first Tab reaches the control that toggles all tasks.",
  "Focus enters the task row. Only the patched build reveals the × button.",
  "On the left, focus skips straight to All. On the right, it reaches Delete. Enter then removes the task.",
];
function render() {
  for (const [id, variant, label] of [
    ["original", "upstream", "All filter"],
    ["patched", "focus-within", "Delete button"],
  ]) {
    const focus = names[step] || label;
    el(id).src = "assets/" + framework + "-" + variant + "-" + step + ".png";
    el(id).alt =
      framework +
      " " +
      variant +
      " after " +
      step +
      " Tab presses. Focus on " +
      focus +
      ".";
    el(id === "original" ? "focusOld" : "focusNew").textContent =
      "Focus → " + focus;
  }
  el("narration").textContent = explain[step];
  el("es").setAttribute("aria-pressed", framework === "javascript-es5");
  el("jq").setAttribute("aria-pressed", framework === "jquery");
  Array.from(el("ticks").children).forEach((b, i) =>
    b.setAttribute("aria-pressed", i === step),
  );
}
function stop() {
  clearInterval(timer);
  timer = null;
  el("play").textContent = "▶ Replay focus";
}
for (const key of ["es", "jq"])
  el(key).onclick = () => {
    stop();
    framework = key === "es" ? "javascript-es5" : "jquery";
    render();
  };
Array.from(el("ticks").children).forEach(
  (b, i) =>
    (b.onclick = () => {
      stop();
      step = i;
      render();
    }),
);
el("play").onclick = () => {
  if (timer) return stop();
  step = 0;
  render();
  el("play").textContent = "Pause";
  timer = setInterval(() => {
    step++;
    render();
    if (step === 3) stop();
  }, 1600);
};
render();

let direction = "reverse";
function showRoutes() {
  const rows = directionEvidence.results.filter(
    (r) => r.framework === el("engine").value && r.direction === direction,
  );
  const names = {
    original: "Hover only",
    focus: "Focus within",
    visible: "Always visible",
  };
  const list = el("routes");
  list.replaceChildren();
  for (const row of rows) {
    const track = document.createElement("div"),
      heading = document.createElement("strong"),
      path = document.createElement("ol"),
      result = document.createElement("b");
    heading.textContent = names[row.mode];
    path.setAttribute("aria-label", heading.textContent + " focus order");
    for (const step of row.trace) {
      const item = document.createElement("li");
      item.textContent = step;
      if (step === "Middle delete") item.className = "target";
      path.append(item);
    }
    result.textContent = row.deleted ? "Deleted" : "Skipped";
    result.className = row.deleted ? "pass" : "fail";
    track.append(heading, path, result);
    list.append(track);
  }
  const last = rows.find((r) => r.mode === "visible");
  el("aftermath").textContent =
    "After deletion, First and Last remained. Focus moved to " +
    (last.focusAfter === "body" ? "the page body" : "the new task input") +
    ". Neither remaining task had focus.";
  Array.from(el("direction").children).forEach((b, i) =>
    b.setAttribute("aria-pressed", i === Number(direction === "forward")),
  );
}
Array.from(el("direction").children).forEach(
  (b, i) =>
    (b.onclick = () => {
      direction = i ? "forward" : "reverse";
      showRoutes();
    }),
);
el("engine").onchange = showRoutes;
showRoutes();
