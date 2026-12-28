const assert = require("node:assert/strict"),
  { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
  });
  try {
    const p = await b.newPage();
    p.setDefaultTimeout(3500);
    p.on("pageerror", (e) => {
      throw e;
    });
    await p.goto(
      process.env.STUDIO_URL ||
        require("node:url").pathToFileURL(process.cwd() + "/docs/studio.html")
          .href,
    );
    const status = () => p.locator("#status").innerText();
    for (const key of ["Enter", "Space", "Tab"]) {
      await p.selectOption("#case", key === "Space" ? " " : key);
      for (const fixed of [false, true]) {
        if (fixed) await p.click("#apply");
        if (key === "Tab") {
          await p.click("#focus");
          await p.keyboard.press("Tab");
          await p.waitForFunction(() =>
            document.getElementById("status").textContent.startsWith("Tab ·"),
          );
          assert.equal(
            await status(),
            fixed ? "Tab · Reached" : "Tab · Skipped",
          );
        } else {
          await p.click("#target");
          assert.equal(await status(), "Click · Activated");
          await p.keyboard.press(key);
          assert.equal(
            await status(),
            key + (fixed ? " · Activated" : " · Blocked"),
          );
        }
      }
    }
    await p.click("#inspect");
    assert.match(await p.innerText("#findings"), /may cancel/);
    await p.fill(
      "#snippet",
      '<button tabindex="-1">Test</button><script>window.unwanted=true</script>',
    );
    await p.click("#inspect");
    assert.match(await p.innerText("#findings"), /Skipped/);
    assert.equal(await p.evaluate(() => window.unwanted), undefined);
    const down = p.waitForEvent("download");
    await p.click("#export");
    assert.equal(
      JSON.parse(require("fs").readFileSync(await (await down).path())).events
        .length,
      10,
    );
    await p.click("#replica");
    assert.match(await p.innerText("#findings"), /one plain text button/);
    await p.fill(
      "#snippet",
      `<button onkeydown="if(event.key==='Enter')event.preventDefault()">Join waitlist</button>`,
    );
    await p.click("#replica");
    assert.equal(await p.innerText("#target"), "Join waitlist");
    await p.click("#target");
    await p.keyboard.press("Enter");
    assert.equal(await status(), "Enter · Blocked");
    await p.click("#apply");
    assert.equal(await p.isVisible("#proof"), false);
    await p.click("#target");
    await p.keyboard.press("Space");
    assert.equal(await p.isVisible("#proof"), false);
    await p.keyboard.press("Enter");
    assert.match(await p.innerText("#proof"), /Blocked → Activated/);
    await p.click("#reset");
    assert.equal(await p.innerText("#target"), "Save draft");
    assert.equal(await p.locator("#log li").count(), 0);
    await p.selectOption("#case", "clean");
    await p.setViewportSize({ width: 375, height: 812 });
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth),
      375,
    );
    await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
    assert.deepEqual(
      await p.evaluate(async () =>
        (await axe.run()).violations.map((v) => [v.id, v.nodes[0].target]),
      ),
      [],
    );
    console.log(
      "Studio: Enter, Space, Tab, static inspection, JSON export, mobile width and axe passed",
    );
  } finally {
    await b.close();
  }
})();
