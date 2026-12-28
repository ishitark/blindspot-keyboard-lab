const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  { spawnSync } = require("node:child_process");
const tmp = fs.mkdtempSync("./.checks-");
function run(status, ...args) {
  const res = spawnSync(process.execPath, args, {
    encoding: "utf8",
    timeout: 60000,
  });
  assert.equal(res.status, status, res.stderr + res.stdout);
  return res;
}
try {
  for (const [id, attr, expected] of [
    [
      "enter",
      "onkeydown=\"if(event.key==='Enter')event.preventDefault()\"",
      "verified",
    ],
    ["tab", 'tabindex="-1"', "verified"],
    [
      "space",
      "onkeydown=\"if(event.key===' ')event.preventDefault()\"",
      "verified",
    ],
    [
      "compound",
      'onkeydown="event.preventDefault();this.dataset.touched=1"',
      "review",
    ],
    ["mixed", 'tabindex="-1" onkeydown="return false"', "review"],
    ["managed", 'role="tab" tabindex="-1"', "review"],
    ["ok", 'class="primary"', "clean"],
  ]) {
    const root = tmp + "/" + id,
      src = root + ".html",
      html = "<button>Cancel</button><button " + attr + ">Next</button>";
    fs.writeFileSync(src, html);
    run(expected === "review" ? 1 : 0, "repair.cjs", src, root);
    assert.equal(fs.readFileSync(src, "utf8"), html);
    assert.equal(
      JSON.parse(fs.readFileSync(root + "/report.json")).outcome,
      expected,
    );
    assert.equal(
      fs.existsSync(root + "/candidate.html"),
      expected === "verified",
    );
    if (id === "managed") {
      const report = JSON.parse(fs.readFileSync(root + "/report.json"));
      assert.deepEqual(report.edits, []);
      assert.match(report.proposals[0].reason, /arrow-key/);
    }
    if (expected === "verified") {
      assert.match(
        run(1, root + "/regression.cjs", src).stderr,
        /AssertionError/,
      );
      run(0, root + "/regression.cjs", root + "/candidate.html");
    }
    console.log(id, expected);
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
