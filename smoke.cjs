const assert = require("node:assert/strict"),
  { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 860 },
    });
    await page.goto(
      require("node:url").pathToFileURL(process.cwd() + "/BlindSpot.html").href,
    );
    await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
    assert.deepEqual(
      await page.evaluate(async () =>
        (await axe.run()).violations.map((v) => [v.id, v.nodes[0].target]),
      ),
      [],
    );
    for (let i = 0; i < 12; i++) {
      await page.locator("aside button").nth(i).click();
      for (const step of await page.locator("#steps button").all()) {
        await step.click();
        await page.evaluate(() =>
          Promise.all([...document.images].map((e) => e.decode())),
        );
      }
      assert.match(await page.locator("#outcome").innerText(), /^Final/);
    }
    const download = page.waitForEvent("download");
    await page.click("#download");
    assert.equal(
      JSON.parse(require("fs").readFileSync(await (await download).path()))
        .length,
      12,
    );
    await page.setViewportSize({ width: 375, height: 812 });
    await page.selectOption("#mobile", "3");
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      375,
    );
    await page.click("#play");
    await page.waitForFunction(
      () =>
        document.querySelector("#outcome").textContent.includes("false → true"),
      null,
      { timeout: 5500 },
    );
    console.log("12 replays, export, mobile layout and autoplay passed");
  } finally {
    await browser.close();
  }
})();
