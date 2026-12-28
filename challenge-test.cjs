const { chromium, firefox } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = process.argv.includes("--firefox")
    ? await firefox.launch()
    : await chromium.launch({
        executablePath: process.env.CHROME || undefined,
      });
  try {
    const p = await browser.newPage({ reducedMotion: "reduce" });
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (err) => errors.push(err.message));
    await p.goto(
      process.env.CHALLENGE_URL ||
        require("node:url").pathToFileURL(process.cwd() + "/docs/index.html")
          .href,
    );
    await p.evaluate(() => document.fonts.ready);
    const step = () =>
      p.evaluate(
        () => document.activeElement.dataset.step || document.activeElement.id,
      );
    for (const width of [320, 375, 768, 1024, 1440]) {
      await p.setViewportSize({ width, height: 850 });
      for (const mode of ["original", "focus", "fixed"]) {
        await p.click('button[data-mode="' + mode + '"]');
        await p.click("#start");
        await p.mouse.move(0, 0);
        for (let n = 0; n < (mode === "fixed" ? 3 : 2); n++)
          await p.keyboard.press("Shift+Tab");
        assert.equal(
          await step(),
          (mode === "fixed" ? "Delete" : "Checkbox") + " · Book a desk",
        );
        if (mode === "fixed") {
          await p.keyboard.press("Enter");
          assert.equal(await step(), "Checkbox · Send the agenda");
          assert.match(await p.innerText("#notice"), /Both other tasks remain/);
          assert.deepEqual(await p.locator("#list label").allTextContents(), [
            "Plan the route",
            "Send the agenda",
          ]);
          for (const next of ["Checkbox · Plan the route", "start"]) {
            await p.keyboard.press("Tab");
            await p.keyboard.press("Space");
            assert.equal(await step(), next);
          }
        } else {
          assert.match(await p.innerText("#timeline"), /skipped/);
          if (mode === "focus") {
            await p.keyboard.press("Tab");
            assert.equal(await step(), "Delete · Book a desk");
          }
        }
      }
      await p.click("#reset");
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
      if (width === 375)
        await p.screenshot({
          path: "artifacts/challenge-mobile.png",
          fullPage: true,
        });
    }
    await p.click("#preview");
    assert.match(await p.innerText("#notice"), /Target reached/);
    await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
    for (const mode of ["focus", "fixed", "original"]) {
      await p.click('button[data-mode="' + mode + '"]');
      const violations = await p.evaluate(async () =>
        (await axe.run()).violations.map((v) => [
          v.id,
          v.nodes.map((n) => n.target),
        ]),
      );
      assert.deepEqual(violations, []);
    }
    await p.evaluate(() => {
      location.hash = "hover";
    });
    await p.waitForSelector("#alwaysShow");
    assert.deepEqual(errors, []);
    console.log(
      "Challenge passed in " +
        browser.browserType().name() +
        ": forward and reverse, repeated deletion, focus recovery, five widths, axe",
    );
  } finally {
    await browser.close();
  }
})();
