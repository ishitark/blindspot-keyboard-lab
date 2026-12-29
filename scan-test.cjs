const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  path = require("node:path"),
  { spawnSync } = require("node:child_process");
const root = fs.mkdtempSync(path.join(process.cwd(), ".checks-scan-"));
try {
  const output = path.join(root, "output");
  function run(file, strict, code) {
    const result = spawnSync(process.execPath, ["scan.cjs"], {
      encoding: "utf8",
      env: {
        ...process.env,
        GITHUB_WORKSPACE: root,
        GITHUB_OUTPUT: output,
        GITHUB_ACTIONS: "true",
        REVIEW_FILE: file,
        REVIEW_STRICT: strict,
      },
    });
    assert.equal(result.status, code, result.stderr);
    return result.stdout;
  }
  const file = "row, 20%.html";
  fs.writeFileSync(
    path.join(root, file),
    '<script>throw Error("PRIVATE")</script>\n<button></button>',
  );
  const text = run(file, "false", 0);
  assert.match(text, /::warning file=row%2C 20%25.html,line=2/);
  assert.doesNotMatch(text, /PRIVATE/);
  assert.equal(fs.readFileSync(output, "utf8"), "findings=1\n");
  assert.match(run(file, "true", 1), /::error/);
  fs.writeFileSync(
    path.join(root, file),
    '<button aria-label="Delete"></button>',
  );
  run(file, "true", 0);
  fs.symlinkSync(
    path.resolve("docs/index.html"),
    path.join(root, "alias.html"),
  );
  for (const bad of [
    "../docs/index.html",
    "alias.html",
    "missing.html",
    "/tmp/external.html",
    "bad\nname.html",
  ])
    run(bad, "false", 2);
  fs.writeFileSync(path.join(root, file), Buffer.alloc(500001));
  run(file, "false", 2);
  fs.writeFileSync(path.join(root, file), Buffer.from([255]));
  run(file, "false", 2);
  console.log(
    "Advisory, strict, redaction, annotations, input limits and checkout boundaries passed",
  );
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
