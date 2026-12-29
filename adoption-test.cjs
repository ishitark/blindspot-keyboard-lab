const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  { spawnSync } = require("node:child_process"),
  { chromium, firefox } = require("playwright");
const base =
  process.env.CHALLENGE_URL ||
  require("node:url").pathToFileURL(process.cwd() + "/docs/index.html").href;
(async () => {
  const b = process.argv.includes("--firefox")
    ? await firefox.launch()
    : await chromium.launch({
        executablePath: process.env.CHROME || undefined,
      });
  const tmp = fs.mkdtempSync(path.join(process.cwd(), ".checks-adoption-"));
  try {
    const p = await b.newPage({ reducedMotion: "reduce" });
    p.setDefaultTimeout(5500);
    p.setDefaultNavigationTimeout(30000);
    const errs = [],
      requests = [];
    p.on("pageerror", (e) => errs.push(e.message));
    const expectedFiles = new Set(
      [
        "compare.html",
        "builder.html",
        "assets/app.css",
        "assets/challenge.css",
        "assets/compare.js",
        "assets/builder.js",
        "assets/manrope.woff2",
        "assets/plex.woff2",
      ].map((f) => new URL(f, base).href),
    );
    p.on("request", (r) => {
      if (!expectedFiles.has(r.url()) || r.method() !== "GET")
        requests.push(r.method() + " " + r.url().slice(-72));
    });
    const open = async (file) => {
      await p.goto(new URL(file, base).href);
      await p.evaluate(() => document.fonts.ready);
      await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
    };
    async function audit() {
      for (const width of [320, 375, 768, 1024, 1440]) {
        await p.setViewportSize({ width, height: 840 });
        assert.equal(
          await p.evaluate(() => document.documentElement.scrollWidth),
          width,
        );
      }
      assert.deepEqual(
        await p.evaluate(async () =>
          (await axe.run()).violations.map((v) => [v.id, v.nodes[0].target]),
        ),
        [],
      );
    }
    await open("builder.html");
    await audit();
    const save = async (name) => {
      const dl = p.waitForEvent("download");
      await p.click("#save");
      const d = await dl;
      assert.equal(d.suggestedFilename(), "focus-check.cjs");
      const file = path.join(tmp, name);
      await d.saveAs(file);
      return file;
    };
    if (!process.env.CHALLENGE_URL) {
      const file = await save("default.cjs");
      for (const broken of [false, true]) {
        const result = spawnSync(
          process.execPath,
          [file, ...(broken ? ["--broken"] : [])],
          { encoding: "utf8", timeout: 30000 },
        );
        assert.equal(result.status, broken ? 1 : 0, result.stderr);
        assert.match(
          result.stdout + result.stderr,
          broken ? /Target missed/ : /PASS/,
        );
      }
    }
    await p.click("#clear");
    assert.ok(await p.isDisabled("#save"));
    await p.fill("#origin", "#from");
    await p.fill("#destination", '[aria-label="Send message"]');
    await p.selectOption("#key", "Tab");
    await p.fill("#count", "51");
    assert.ok(await p.isDisabled("#save"));
    await p.fill("#count", "1");
    if (!process.env.CHALLENGE_URL) {
      const verify = require(await save("custom.cjs"));
      const fixture = await b.newPage();
      await fixture.setContent(
        '<button id="from">Start</button><button aria-label="Send message">Send</button>',
      );
      await verify(fixture);
      await fixture.close();
    }
    await p.click("button[type=reset]");
    await p.waitForFunction(() =>
      document.querySelector("#code").value.includes("remove-middle"),
    );
    for (const random of [0.1, 0.9]) {
      await p.addInitScript((value) => {
        Math.random = () => value;
      }, random);
      await open("compare.html");
      await audit();
      assert.ok(await p.isDisabled("#begin"));
      await p.selectOption("#role", { index: 3 });
      await p.click("#begin");
      await p.mouse.move(0, 0);
      for (let round = 0; round < 2; round++) {
        const fixed = (round === 0) === random > 0.5;
        assert.equal(
          await p.getAttribute("#list", "data-mode"),
          fixed ? "fixed" : "focus",
        );
        assert.doesNotMatch(await p.innerText("body"), /AI patch|Full repair/);
        await audit();
        await p.click("#start");
        await p.mouse.move(0, 0);
        for (let n = 0; n < (fixed ? 3 : 2); n++)
          await p.keyboard.press("Shift+Tab");
        if (fixed) {
          await p.keyboard.press("Enter");
          assert.equal(await p.locator("#list label").count(), 2);
        }
        await p.click("#advance");
      }
      await audit();
      await p.click("#choice button:last-child");
      await audit();
      const report = await p.inputValue("#result");
      assert.match(
        report,
        /Full repair · Correct task · keyboard · Shift\+Tab used · Neighbor focused/,
      );
      assert.match(report, /AI patch · Incomplete/);
      assert.match(report, /Preference · Unsure/);
      assert.doesNotMatch(report, /Send message|#from|http|@/);
      await p.click("#leave");
      assert.equal(await p.inputValue("#result"), "");
      assert.ok(await p.isDisabled("#begin"));
    }
    assert.deepEqual(errs, []);
    assert.deepEqual(requests, []);
    console.log(
      "Passed",
      b.browserType().name(),
      "two orders, opt-in, partial results, discard, builder, five widths and axe",
    );
  } finally {
    await b.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})();
