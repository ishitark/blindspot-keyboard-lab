// Check keyboard parity on a trusted local, self-contained HTML page.
const fs = require("node:fs"),
  { chromium } = require("playwright");
const file = process.argv[2];
if (!file || !fs.existsSync(file)) {
  console.error("Usage: npm run check -- path/to/page.html");
  process.exit(2);
}
const html = fs.readFileSync(file, "utf8");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
  });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(2500);
    await page.route("**/*", (route) => route.abort());
    async function load() {
      await page.goto("about:blank");
      await page.setContent(html);
    }
    await load();
    const selector = "button:enabled";
    const count = await page.locator(selector).count();
    const results = [];
    for (let i = 0; i < count; i++) {
      await load();
      const button = page.locator(selector).nth(i);
      if (!(await button.isVisible())) continue;
      const label = await button.evaluate(
        (e) => e.getAttribute("aria-label") || e.innerText || "(unnamed)",
      );
      const trace = {};
      for (const action of ["click", "Enter", "Space"]) {
        await load();
        await page.evaluate(() => {
          window.__bsEvents = [];
          document.addEventListener(
            "click",
            (e) =>
              window.__bsEvents.push(
                [...document.querySelectorAll("button:enabled")].indexOf(
                  e.target.closest("button"),
                ),
              ),
            true,
          );
          document.addEventListener("submit", (e) => e.preventDefault(), true);
        });
        if (action === "click") await button.click();
        else {
          let reached = false;
          for (let n = 0; n < 100; n++) {
            await page.keyboard.press("Tab");
            if (await button.evaluate((e) => e === document.activeElement)) {
              reached = true;
              break;
            }
          }
          if (!reached) {
            trace[action] = "not reached within 100 Tabs";
            continue;
          }
          await page.keyboard.press(action);
        }
        trace[action] = await page.evaluate(
          (i) =>
            window.__bsEvents?.includes(i) ? "activated" : "no click observed",
          i,
        );
      }
      results.push({
        button: label,
        ...trace,
        review: Object.values(trace).some((v) => v !== "activated"),
      });
    }
    console.table(results);
    if (!results.length) throw Error("No visible enabled native buttons found");
    if (results.some((row) => row.review)) process.exitCode = 1;
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 2;
});
