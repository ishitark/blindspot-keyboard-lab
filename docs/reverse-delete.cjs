// Save in a project with Playwright installed. Run node reverse-delete.cjs
// For a local fixture, replace the setup and pass your own locators to checkReverseDelete.
// Use disposable data. Enter removes a task.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

async function checkReverseDelete(
  page,
  { start, target, remaining, expected, next, presses = 3 },
) {
  await start.focus();
  await page.mouse.move(0, 0);
  for (let i = 0; i < presses; i++) await page.keyboard.press("Shift+Tab");
  // Check before Enter so an unexpected control is never intentionally activated.
  assert.equal(
    await target.evaluate((node) => node === document.activeElement),
    true,
    "Reverse navigation skipped the intended Delete button",
  );
  await page.keyboard.press("Enter");
  await target.waitFor({ state: "detached" });
  assert.deepEqual(
    await remaining.allTextContents(),
    expected,
    "A different task changed",
  );
  assert.equal(
    await next.evaluate((node) => node === document.activeElement),
    true,
    "Focus did not move to the next task",
  );
}
module.exports = { checkReverseDelete };
if (require.main === module)
  (async () => {
    const patch = process.argv.includes("--ai");
    const browser = await chromium.launch({
      executablePath: process.env.CHROME || undefined,
    });
    try {
      const page = await browser.newPage();
      await page.goto("https://ishitark.github.io/blindspot-keyboard-lab/");
      await page
        .getByRole("button", {
          name: patch ? "AI patch" : "Full repair",
          exact: true,
        })
        .click();
      await checkReverseDelete(page, {
        start: page.getByRole("button", { name: /Start here/ }),
        target: page.locator('[aria-label="Delete Book a desk"]'),
        remaining: page.locator("#list label"),
        expected: ["Plan the route", "Send the agenda"],
        next: page.getByRole("checkbox", { name: "Send the agenda" }),
      });
      console.log(
        "PASS · reverse navigation, correct deletion and focus recovery",
      );
    } finally {
      await browser.close();
    }
  })().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
