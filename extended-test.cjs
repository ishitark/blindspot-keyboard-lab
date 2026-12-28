const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
  });
  const base =
    process.env.WORKSPACE_URL ||
    require("node:url").pathToFileURL(process.cwd() + "/docs/workspace.html").href;
  try {
    const page = await browser.newPage({
      viewport: { width: 1240, height: 900 },
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(5500);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const t = (id) => page.innerText("#" + id);
    const checkWidth = async (width) => {
      await page.setViewportSize({ width, height: 850 });
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
        page.url(),
      );
    };
    async function scan() {
      await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
      const errors = await page.evaluate(async () =>
        (await axe.run()).violations.map((v) => [v.id, v.nodes[0].target]),
      );
      assert.deepEqual(errors, [], page.url() + JSON.stringify(errors));
    }
    const download = async (id) => {
      const wait = page.waitForEvent("download");
      await page.click("#" + id);
      return fs.readFileSync(await (await wait).path(), "utf8");
    };
    await page.goto(base);
    await page.click("#check");
    await page.keyboard.press("Enter");
    await page.click("#fix");
    await page.keyboard.press("Enter");
    assert.equal(await page.isVisible("#receipt"), true);
    await scan();
    await page.click("#open");
    await page.click("#example");
    await page.click("#loader .primary");
    await page.click("#showRoute");
    assert.match(await t("position"), /1 OF 2/);
    await page.click("#nextStep");
    assert.match(await t("stepDesc"), /Enter cancelled/);
    await page.click("#fix");
    await page.click("#fix");
    assert.match(await t("position"), /OF 3/);
    assert.equal(await page.isDisabled("#fix"), true);
    await page.fill("#replacement", 'Mountain "sunset" & <trees>');
    await page.click("#fix");
    const result = await download("save");
    assert.match(
      result,
      /alt="Mountain &quot;sunset&quot; &amp; &lt;trees&gt;"/,
    );
    assert.equal(JSON.parse(await download("export")).findings.length, 0);
    await page.click("#showChanges");
    assert.match(await t("changes"), /Added alt/);
    await page.click("#undo");
    await page.check("#decorative");
    await page.click("#fix");
    assert.match(await download("save"), /alt=""/);
    await page.click("#open");
    await page.fill(
      "#input",
      '<button tabindex="-1">PrivateLabel</button>\n'.repeat(122),
    );
    await page.click("#loader .primary");
    for (let i = 0; i < 10; i++) await page.click("#next");
    assert.match(await t("pageTitle"), /121–122/);
    await page.click("#choices button:last-child");
    assert.equal(await t("line"), "LINE 122");
    await page.click("#fix");
    await page.click("#undo");
    assert.match(await t("summary"), /122 FLAGS/);
    await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
    assert.doesNotMatch(await page.textContent("#paper"), /PrivateLabel/);
    await page.emulateMedia({ media: "print" });
    assert.equal(await page.isVisible("#paper"), true);
    assert.equal(await page.isVisible("main"), false);
    await page.emulateMedia({ media: "screen" });
    await page.click("#open");
    await page.setInputFiles("#file", {
      name: "sample.html",
      mimeType: "text/html",
      buffer: Buffer.from(
        '\uFEFF<main>\r\n<button tabindex="-1">🚀</button>\r\n</main>',
      ),
    });
    await page.waitForFunction(() =>
      document.querySelector("#input").value.includes("🚀"),
    );
    await page.click("#loader .primary");
    await page.click("#fix");
    assert.equal(
      await download("save"),
      "\uFEFF<main>\r\n<button >🚀</button>\r\n</main>",
    );
    for (const width of [320, 375, 768, 1024, 1440]) await checkWidth(width);
    console.log(
      "Verified receipt, tab map, attribute escaping, decorative alt, 122 findings, private report, BOM and CRLF",
    );
    for (const path of [
      "study.html",
      "replay.html",
      "audit.html",
      "studio.html",
    ]) {
      await page.goto(new URL(path, base).href);
      await page.evaluate(() => document.fonts.ready);
      if (path === "study.html") {
        for (const id of ["es", "jq"]) {
          await page.click("#" + id);
          for (let n = 0; n < 4; n++) {
            await page.locator("#ticks button").nth(n).click();
            await page.evaluate(() =>
              Promise.all([...document.images].map((img) => img.decode())),
            );
          }
          assert.match(await t("focusOld"), /All filter/);
          assert.match(await t("focusNew"), /Delete button/);
        }
        for (const engine of ["jquery", "javascript-es5"]) {
          await page.selectOption("#engine", engine);
          for (const [i, count] of [
            [0, 1],
            [1, 2],
          ]) {
            await page.locator("#direction button").nth(i).click();
            assert.equal(await page.locator("#routes .target").count(), count);
            assert.match(
              await t("aftermath"),
              engine === "jquery" ? /new task input/ : /page body/,
            );
          }
        }
        await page.click("#play");
        await page.waitForFunction(
          () =>
            document
              .getElementById("focusNew")
              .textContent.includes("Delete button"),
          null,
          { timeout: 7500 },
        );
      } else if (path === "audit.html") {
        assert.equal(await page.locator("td button").count(), 25);
        await page.locator("td button").last().click();
        assert.match(await t("head"), /0 of 5/);
      } else if (path === "replay.html")
        assert.equal(await page.locator("aside button").count(), 12);
      for (const w of [320, 375, 768, 1024, 1440]) await checkWidth(w);
      await scan();
      console.log(path, "navigation, interaction, width and axe passed");
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
