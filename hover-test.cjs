const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
  });
  try {
    const page = await b.newPage();
    page.setDefaultTimeout(4000);
    const root =
      process.env.WORKSPACE_URL ||
      require("node:url").pathToFileURL(process.cwd() + "/docs/workspace.html")
        .href;
    const url = new URL(root);
    url.hash = "hover";
    await page.goto(url.href);
    assert.match(await page.innerText("#issue"), /only on hover/);
    assert.match(await page.innerText("#diff"), /:focus-within/);
    const original = await page.inputValue("#input");
    await page.click("#fix");
    assert.match(await page.innerText("#summary"), /0 FLAGS/);
    const download = page.waitForEvent("download");
    await page.click("#save");
    const edited = fs.readFileSync(await (await download).path(), "utf8");
    const challenge = await b.newPage();
    await challenge.route("**/*", (r) => r.abort());
    for (const [html, reachable] of [
      [original, false],
      [edited, true],
    ]) {
      await challenge.goto("about:blank");
      await challenge.setContent(html);
      await challenge.keyboard.press("Tab");
      assert.equal(
        await challenge.evaluate(() => document.activeElement.tagName),
        "INPUT",
      );
      await challenge.keyboard.press("Tab");
      assert.equal(
        await challenge.evaluate(
          () => document.activeElement.tagName === "BUTTON",
        ),
        reachable,
      );
      await challenge.locator(".task").hover();
      assert.ok(await challenge.locator("button").isVisible());
    }
    await page.click("#undo");
    assert.match(await page.innerText("#summary"), /1 FLAGS?/);
    await page.check("#alwaysShow");
    assert.doesNotMatch(await page.innerText("#diff"), /focus-within/);
    await page.click("#fix");
    const saved = page.waitForEvent("download");
    await page.click("#save");
    const visible = fs.readFileSync(await (await saved).path(), "utf8");
    for (const [markup, expected] of [
      [edited, "INPUT"],
      [visible, "BUTTON"],
    ]) {
      await challenge.goto("about:blank");
      await challenge.setContent(markup + '<a href="#end">End</a>');
      await challenge.mouse.move(0, 0);
      await challenge.locator("a").focus();
      await challenge.keyboard.press("Shift+Tab");
      assert.equal(
        await challenge.evaluate(() => document.activeElement.tagName),
        expected,
      );
    }
    await page.click("#undo");
    assert.equal(await page.inputValue("#input"), original);
    const variants = [
      [
        original.replace(
          '<label><input type="checkbox"> Book a desk</label>',
          "Plain text",
        ),
        false,
      ],
      [
        original.replace("display: block;", "display: block; color: navy;"),
        false,
      ],
      [original.replace('type="checkbox"', 'type="checkbox" disabled'), false],
      [original.replace(".task:hover", ".task:focus-within"), false],
      [original.replace("task", "task"), true],
      [
        original.replaceAll("task", "entry").replaceAll("remove", "action"),
        true,
      ],
    ];
    for (const [markup, editable] of variants) {
      assert.equal(
        await page.evaluate(
          (s) => window.scanMarkup(s).issues.some((f) => !!f.edit),
          markup,
        ),
        editable,
      );
    }
    console.log(
      "Hover finding, CSS rescan, actual Tab order, retained pointer path and conservative review passed",
    );
  } finally {
    await b.close();
  }
})();
