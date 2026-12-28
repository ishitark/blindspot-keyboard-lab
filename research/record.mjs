// Compile the checked experiment into an Irys Blackboard and export only public evidence.
import fs from "node:fs";
import assert from "node:assert/strict";
import { addEntriesToBb } from "@iqidis/blackboard-mcp/dist/logic.js";
import { loadState, saveState } from "@iqidis/blackboard-mcp/dist/store.js";
const manual = JSON.parse(fs.readFileSync("docs/todomvc-results.json", "utf8"));
const { suggestion, ...tested } = JSON.parse(
  fs.readFileSync("docs/model-validation.json", "utf8"),
);
assert.equal(suggestion.css, tested.patch);
assert.deepEqual(tested, manual);
assert.equal(tested.results.length, 12);
assert.ok(
  tested.results.every(
    (r) =>
      r.consistent &&
      r.passes === (r.variant === "upstream" && r.journey === "delete" ? 0 : 3),
  ),
);
const navigation = ["directions", "firefox"].map((file) =>
  JSON.parse(fs.readFileSync("docs/" + file + ".json", "utf8")),
);
for (const report of navigation) {
  assert.equal(report.revision, tested.revision);
  assert.equal(report.styles.focus, suggestion.css);
  assert.equal(report.results.length, 12);
  for (const framework of ["javascript-es5", "jquery"])
    for (const mode of ["original", "focus", "visible"])
      for (const direction of ["forward", "reverse"]) {
        const row = report.results.find(
          (r) =>
            r.framework === framework &&
            r.mode === mode &&
            r.direction === direction,
        );
        const expected =
          mode === "visible" || (mode === "focus" && direction === "forward");
        assert.equal(row.deleted, expected);
        assert.equal(row.trace.includes("Middle delete"), expected);
        assert.deepEqual(
          row.remaining,
          expected ? ["First", "Last"] : ["First", "Middle", "Last"],
        );
      }
}
const id = "blindspot-field-study",
  date = new Date().toISOString();
const board = loadState(id) || {
  id,
  task: "Why does TodoMVC skip the delete button and does the proposed change preserve existing controls?",
  iteration: 0,
  entries: [],
  documents: [],
  signals: [],
  metadata: {},
  created_at: date,
  updated_at: date,
};
const previous = board.iteration++,
  doc = "study-" + board.iteration;
board.documents.push({
  id: doc,
  name: "Evidence for " + tested.revision,
  text: JSON.stringify({ suggestion, ...tested, navigation }),
  sections: ["baseline", "recommendation", "validation", "navigation"],
  sections_read: ["baseline", "recommendation", "validation", "navigation"],
  read_status: "read",
});
function record(section, type, label, content, evidence, supports = []) {
  const prior = board.entries.find(
    (e) => e.iteration === previous && e.label === label,
  );
  return addEntriesToBb(
    board,
    [
      {
        type,
        label,
        content,
        source: { document: doc, section, evidence: JSON.stringify(evidence) },
        supports_entries: supports,
        supersedes_entries: prior ? [prior.id] : [],
        tags: ["todomvc", section],
        confidence: 1,
      },
    ],
    "blindspot-study",
  ).newEntries[0];
}
const rows = (variant) => tested.results.filter((r) => r.variant === variant);
const baseline = record(
  "baseline",
  "observation",
  "Observed failure",
  "Mouse deletion passed 6/6. Tab could not reach Delete in 6/6 trials.",
  rows("upstream"),
);
const proposal = record(
  "recommendation",
  "observation",
  "Model output",
  suggestion.css,
  suggestion,
  [baseline.id],
);
const verification = record(
  "validation",
  "observation",
  "Browser retest",
  "Keyboard deletion passed 6/6. Mouse deletion and keyboard completion both stayed at 6/6.",
  rows("focus-within"),
  [baseline.id, proposal.id],
);
const counterexample = record(
  "navigation",
  "observation",
  "Reverse navigation",
  "The focus rule skipped Delete in reverse in both builds and browsers. Keeping Delete visible worked from either direction in these runs.",
  navigation,
  [verification.id],
);
board.updated_at = date;
saveState(board);
const excerpt = [baseline, proposal, verification, counterexample].map(
  ({ label, id, content, source, supports_entries }) => ({
    id,
    label,
    content,
    section: source.section,
    links: supports_entries,
  }),
);
fs.writeFileSync(
  "docs/study-evidence.json",
  JSON.stringify(
    { revision: tested.revision, model: suggestion.model, entries: excerpt },
    null,
    2,
  ) + "\n",
);
console.log(
  "Saved Irys evidence",
  excerpt.map((e) => e.id),
);
