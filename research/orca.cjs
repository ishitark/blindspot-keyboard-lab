const { firefox } = require("playwright");
(async () => {
  const b = await firefox.launch({ headless: false });
  try {
    const p = await b.newPage();
    await p.goto("file://" + process.cwd() + "/docs/index.html");
    await p.waitForTimeout(2200);
    await p.click("button[data-mode=fixed]");
    await p.waitForTimeout(1200);
    await p.click("#start");
    for (const k of ["Shift+Tab", "Shift+Tab", "Shift+Tab", "Enter"]) {
      await p.waitForTimeout(1400);
      await p.keyboard.press(k);
      console.log(await p.evaluate(() => document.activeElement.dataset.step));
    }
    await p.waitForTimeout(3000);
  } finally {
    await b.close();
  }
})();
