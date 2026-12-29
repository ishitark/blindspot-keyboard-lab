const { chromium, firefox } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
(async () => {
  const b = process.argv.includes("--firefox")
    ? await firefox.launch()
    : await chromium.launch({
        executablePath: process.env.CHROME || undefined,
      });
  try {
    const p = await b.newPage();
    const base =
      process.env.CHALLENGE_URL ||
      require("node:url").pathToFileURL(process.cwd() + "/docs/index.html")
        .href;
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(new URL("install.html", base).href);
    const workflow = fs.readFileSync("docs/blindspot.yml", "utf8");
    assert.equal(await p.inputValue("#workflow"), workflow);
    const download = p.waitForEvent("download");
    await p.click("#download");
    const d = await download;
    assert.equal(d.suggestedFilename(), "blindspot.yml");
    assert.equal(fs.readFileSync(await d.path(), "utf8"), workflow);
    for (const bad of [
      "../x.html",
      "./x.html",
      "/etc/example.html",
      "x\x27.html",
      "x${{express}}.html",
      "bad.txt",
      "dir//x.html",
      "",
    ]) {
      await p.fill("#file", bad);
      assert.ok(await p.isDisabled("#copy"));
      assert.equal(await p.inputValue("#workflow"), "");
    }
    await p.fill("#file", "web/my page.html");
    await p.selectOption("#policy", "true");
    assert.equal(
      await p.inputValue("#workflow"),
      workflow
        .replace("index.html", "web/my page.html")
        .replace("findings: 'false'", "findings: 'true'"),
    );
    const raw = require("./docs/historical-results.json");
    const rows = p.locator(".pairs details");
    assert.equal(await rows.count(), raw.length);
    for (let i = 0; i < raw.length; i++) {
      const row = rows.nth(i),
        r = raw[i];
      await row.locator("summary").click();
      assert.equal(
        await row.locator("b").innerText(),
        r.base.flags.length + " → " + r.head.flags.length,
      );
      assert.equal(
        await row.locator("a").first().getAttribute("href"),
        "https://github.com/" + r.repo + "/pull/" + r.number,
      );
    }
    for (const width of [320, 375, 768, 1024, 1440]) {
      await p.setViewportSize({ width, height: 850 });
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
    }
    await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
    assert.deepEqual(
      await p.evaluate(async () =>
        (await axe.run()).violations.map((v) => [v.id, v.nodes[0].target]),
      ),
      [],
    );
    assert.deepEqual(errors, []);
    console.log(
      b.browserType().name(),
      "installer download, path validation, historical evidence, widths and axe passed",
    );
  } finally {
    await b.close();
  }
})();
