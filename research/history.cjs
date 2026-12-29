// Fetch only pinned source text. No templates, scripts or application code are evaluated.
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict"),
  { execFileSync } = require("node:child_process");
global.window = {};
require("../docs/assets/inspector.js");
const pairs = require("./pairs.json");
const report = [];
for (const { repo, number, file, base, head, key } of pairs) {
  const entry = { repo, number, file };
  for (const [side, sha] of Object.entries({ base, head })) {
    const url =
      "https://raw.githubusercontent.com/" + repo + "/" + sha + "/" + file;
    const data = process.argv[2]
      ? fs.readFileSync(path.join(process.argv[2], key + "-" + side))
      : execFileSync(
          "curl",
          [
            "--fail",
            "--silent",
            "--show-error",
            "--location",
            "--retry",
            "2",
            "--max-time",
            "60",
            url,
          ],
          { maxBuffer: 500000 },
        );
    const src = new TextDecoder("utf8", { fatal: true }).decode(data);
    const flags = window
      .scanMarkup(src)
      .issues.filter((x) => x.title === "Check the accessible name")
      .map(({ line, tag }) => ({ line, tag }));
    entry[side] = { sha, bytes: data.length, flags };
  }
  report.push(entry);
  console.log(
    repo,
    file,
    entry.base.flags.length,
    "→",
    entry.head.flags.length,
  );
}
const dest = path.resolve(__dirname, "../docs/historical-results.json");
if (process.env.UPDATE_HISTORICAL_RESULTS === "1")
  fs.writeFileSync(dest, JSON.stringify(report, null, 2) + "\n");
else
  assert.deepEqual(
    report,
    JSON.parse(fs.readFileSync(dest, "utf8")),
    "Historical results changed. Inspect raw inputs and flags.",
  );
