import fs from "node:fs";
import { loadState, saveState } from "@iqidis/blackboard-mcp/dist/store.js";
import { addEntriesToBb } from "@iqidis/blackboard-mcp/dist/logic.js";
const data = JSON.parse(fs.readFileSync("captures.json"));
const id = "blindspot-lab",
  now = new Date().toISOString();
const bb = loadState(id) || {
  id,
  task: "Track keyboard regression evidence across local runs",
  iteration: 0,
  entries: [],
  signals: [],
  documents: [],
  metadata: {},
  created_at: now,
  updated_at: now,
};
const previous = bb.iteration++;
const document = "run-" + bb.iteration;
bb.documents.push({
  id: document,
  name: "Keyboard lab " + bb.iteration,
  text: fs.readFileSync("evidence.json", "utf8"),
  sections: data.map((d) => d.title),
  sections_read: data.map((d) => d.title),
  read_status: "read",
});
const entries = data.map((d) => {
  const evidence = JSON.stringify(d.results);
  const last = bb.entries.find(
    (e) => e.iteration === previous && e.label === d.title,
  );
  d.history = !last
    ? "First observation"
    : last.source.evidence === evidence
      ? "Unchanged from prior run"
      : "Changed since prior run";
  return {
    type: "observation",
    label: d.title,
    content: d.history + " · " + d.metric + " · " + d.fix,
    source: { document, section: d.title, evidence },
    confidence: 1,
    tags: ["keyboard", d.metric],
    supersedes_entries: last ? [last.id] : [],
  };
});
addEntriesToBb(bb, entries, "blindspot");
bb.updated_at = now;
saveState(bb);
const payload = JSON.stringify({ data, run: bb.iteration }).replaceAll(
  "<",
  "\\u003c",
);
fs.writeFileSync(
  "BlindSpot.html",
  fs.readFileSync("lab.html", "utf8").replace("/*RUN*/", () => payload),
);
console.log(
  "Saved local Irys Blackboard run",
  bb.iteration,
  bb.entries.length,
  "observations",
);
