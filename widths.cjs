const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME });
  try {
    for (let width of [320, 375, 768, 1280]) {
      const p = await b.newPage({ viewport: { width, height: 840 } });
      await p.goto(
        process.env.STUDIO_URL ||
          require("node:url").pathToFileURL(process.cwd() + "/docs/studio.html")
            .href,
      );
      for (const [html, key] of [
        ['<button tabindex="-1">Next</button>', "Tab"],
        [
          `<button onkeydown="if(event.key===' ')event.preventDefault()">New item</button>`,
          "Space",
        ],
      ]) {
        await p.fill("#snippet", html);
        await p.click("#replica");
        for (const fixed of [false, true]) {
          if (fixed) await p.click("#apply");
          await p.click(key === "Tab" ? "#focus" : "#target");
          await p.keyboard.press(key);
          if (fixed) await p.waitForSelector("#proof", { timeout: 2500 });
          else if (key === "Tab")
            await p.waitForFunction(() =>
              document.getElementById("status").textContent.includes("Skipped"),
            );
          assert.equal(
            await p.evaluate(() => document.documentElement.scrollWidth),
            width,
          );
        }
      }
      console.log(
        width,
        "paired action confirmed for Tab and Space, no overflow",
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
