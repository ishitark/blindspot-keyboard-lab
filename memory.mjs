import { loadState, saveState } from "@iqidis/blackboard-mcp/dist/store.js";
import { addEntriesToBb } from "@iqidis/blackboard-mcp/dist/logic.js";
export function remember(project, report) {
  if (!/^[a-zA-Z0-9_-]{1,48}$/.test(project))
    throw Error("Use a short alphanumeric BLINDSPOT_PROJECT name.");
  const id = "repair-" + project,
    now = new Date().toISOString();
  const bb = loadState(id) || {
    id,
    task: "Track changes in button activation",
    iteration: 0,
    entries: [],
    signals: [],
    documents: [],
    metadata: {},
    created_at: now,
    updated_at: now,
  };
  const previous = bb.iteration++,
    document = "run-" + bb.iteration;
  const history = [];
  const entries = report.before.map((row, i) => {
    const key = "button-" + row.index;
    const last = bb.entries.find(
      (e) => e.iteration === previous && e.label === key,
    );
    const fail = (actions) => Object.values(actions).some((v) => v !== "pass");
    const past = last && JSON.parse(last.source.evidence);
    const state = !last
      ? "first seen"
      : fail(past.before) && !fail(row.actions)
        ? "resolved in input"
        : !fail(past.before) && fail(row.actions)
          ? "regressed"
          : JSON.stringify(past.before) === JSON.stringify(row.actions)
            ? "unchanged"
            : "changed";
    const evidence = JSON.stringify({
      before: row.actions,
      after: report.after[i]?.actions,
      outcome: report.outcome,
    });
    history.push({ key, state });
    return {
      type: "observation",
      label: key,
      content: state,
      source: { document, section: key, evidence },
      confidence: 1,
      tags: ["keyboard"],
      supersedes_entries: last ? [last.id] : [],
    };
  });
  const sections = entries.map((e) => e.label);
  bb.documents.push({
    id: document,
    name: document,
    text: JSON.stringify(entries.map((e) => e.source)),
    sections,
    sections_read: sections,
    read_status: "read",
  });
  addEntriesToBb(bb, entries, "blindspot-repair");
  bb.updated_at = now;
  saveState(bb);
  return { run: bb.iteration, history };
}
