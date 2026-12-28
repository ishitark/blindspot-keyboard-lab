import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "blindspot-memory-"));
process.env.CLAUDE_PROJECT_DIR = dir;
try {
  const { remember } = await import("./memory.mjs");
  const row = (id, label, failed = false) => ({
    label,
    controlId: id,
    actions: {
      click: "pass",
      Enter: failed ? "blocked" : "pass",
      Space: "pass",
    },
  });
  function test(rows, states) {
    const before = rows.map((r, index) => ({ ...r, index }));
    const memory = remember("demo", { before, after: before, outcome: "test" });
    assert.deepEqual(
      memory.history.map((v) => v.state),
      states,
    );
  }
  const a = row("submit-private", "Private application", true),
    b = row(null, "My confidential action");
  test([a, b], ["first seen", "first seen"]);
  test([b, a], ["unchanged", "unchanged"]);
  test(
    [b, row("submit-private", "Renamed")],
    ["unchanged", "resolved in input"],
  );
  test([a, b], ["regressed", "unchanged"]);
  test([b, b], ["identity uncertain", "identity uncertain"]);
  test([b], ["first seen"]);
  const serialized = fs.readFileSync(
    path.join(dir, ".blackboard", "repair-demo", "state.json"),
    "utf8",
  );
  assert.doesNotMatch(
    serialized,
    /Private application|submit-private|confidential action|Renamed/,
  );
  console.log(
    "Irys memory: reorder, rename, resolution, regression, duplicates and stored label privacy passed",
  );
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
