const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
  });
  try {
    const p = await b.newPage(),
      errors = [];
    p.setDefaultTimeout(4500);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(
      process.env.WORKSPACE_URL ||
        require("node:url").pathToFileURL(process.cwd() + "/docs/workspace.html")
          .href,
    );
    await p.evaluate(() => document.fonts.ready);
    const t = (id) => p.innerText("#" + id);
    const download = async (selector) => {
      let a = p.waitForEvent("download");
      await p.click(selector);
      return fs.readFileSync(await (await a).path(), "utf8");
    };
    for (const width of [320, 375, 768, 1024, 1440]) {
      await p.setViewportSize({ width, height: 900 });
      await p.click("#sample");
      await p.click("#restart");
      await p.click("#check");
      assert.match(await t("clickState"), /Passed/);
      await p.keyboard.press("Enter");
      assert.match(await t("enterState"), /Blocked/);
      await p.click("#fix");
      await p.keyboard.press("Enter");
      assert.equal(await t("summary"), "1 VERIFIED");
      assert.equal(JSON.parse(await download("#export")).confirmed, true);
      await p.click("#undo");
      await p.click("#fix");
      await p.keyboard.press("Enter");
      assert.equal(JSON.parse(await download("#export")).confirmed, false);
      await p.click("#open");
      await p.click("#example");
      await p.click("#loader .primary");
      assert.match(await t("summary"), /3 FLAGS/);
      await p.click("#fix");
      assert.match(await t("summary"), /2 FLAGS/);
      await p.click("#fix");
      assert.match(await t("summary"), /1 FLAGS/);
      const html = await download("#save");
      assert.doesNotMatch(html, /onkeydown|tabindex/);
      assert.match(html, /route.png/);
      await p.click("#undo");
      assert.match(await t("summary"), /2 FLAGS/);
      await p.click("#restart");
      assert.match(await t("summary"), /3 FLAGS/);
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
      console.log(
        width,
        "click, block, paired repair, unpaired check, export and undo passed",
      );
    }
    await p.click("#open");
    await p.setInputFiles("#file", {
      name: "private.html",
      mimeType: "text/html",
      buffer: Buffer.from(
        '<button tabindex="-1">PRIVATE_NAME</button><script>window.unwanted=true</script>',
      ),
    });
    await p.waitForFunction(() =>
      document.querySelector("#input").value.includes("PRIVATE_NAME"),
    );
    await p.click("#loader .primary");
    assert.equal(await p.evaluate(() => window.unwanted), undefined);
    assert.doesNotMatch(await download("#export"), /PRIVATE_NAME|unwanted/);
    await p.click("#fix");
    assert.match(await t("summary"), /0 FLAGS/);
    assert.equal(
      await download("#save"),
      "<button >PRIVATE_NAME</button><script>window.unwanted=true</script>",
    );
    await p.click("#sample");
    await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
    for (const state of ["#restart", "#open", "#example"]) {
      await p.click(state);
      if (state === "#example") await p.click("#loader .primary");
      const violations = await p.evaluate(async () =>
        (await axe.run()).violations.map((v) => [v.id, v.nodes[0].target]),
      );
      assert.deepEqual(violations, []);
    }
    assert.deepEqual(errors, []);
    console.log("File handling, inert scripts, privacy, DOM checks passed");
  } finally {
    await b.close();
  }
})();
