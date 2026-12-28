// Opt-in third-party benchmark. Supply a local checkout of the pinned upstream commit.
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict"),
  { chromium } = require("playwright");
const revision = "ff43b02e59dfa604386bb382034b2cd07c2bcd8a";
const root = process.argv[2];
if (!root) throw Error("Pass a local TodoMVC checkout path");
const repeats = 3,
  limit = 20;
const modelRun = process.argv.includes("--model");
const suggestion = modelRun
  ? JSON.parse(fs.readFileSync("artifacts/suggestion.json", "utf8"))
  : null;
const patch =
  suggestion?.css || ".todo-list li:focus-within .destroy { display: block; }";
if (
  !/^\.todo-list li:focus-within (?:button)?\.destroy \{ display: (?:inline-block|block|flex); \}$/.test(
    patch,
  )
)
  throw Error("Unsupported CSS candidate");
const output = { revision, patch, repeats, limit, results: [] };
async function test(browser, framework, variant, journey, capture) {
  const folder = path.resolve(root, "examples", framework, "dist");
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    serviceWorkers: "block",
  });
  const errors = [],
    loaded = [],
    trail = [];
  page.setDefaultTimeout(3500);
  try {
    await page.route("**/*", async (r) => {
      const url = new URL(r.request().url()),
        file = url.pathname.slice(1);
      if (
        url.origin === "https://fixture.test" &&
        /^[a-z0-9.-]+\.(js|html|css)$/.test(file) &&
        fs.existsSync(path.join(folder, file))
      ) {
        loaded.push(file);
        return r.fulfill({ path: path.join(folder, file) });
      }
      return r.abort();
    });
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("https://fixture.test/index.html");
    if (variant === "focus-within") await page.addStyleTag({ content: patch });
    assert.ok(loaded.includes("index.css") && loaded.includes("app.js"));
    const field = page.locator(".new-todo"),
      row = page.locator(".todo-list li"),
      del = row.locator(".destroy");
    await field.waitFor();
    async function reach(selector) {
      for (let n = 0; n <= limit; n++) {
        const state = await page.evaluate((sel) => {
          const el = document.activeElement;
          return {
            match: el.matches(sel),
            description:
              el.tagName.toLowerCase() +
              (el.classList.length ? "." + [...el.classList].join(".") : ""),
          };
        }, selector);
        trail.push(state.description);
        if (
          capture &&
          journey === "delete" &&
          selector === ".todo-list .destroy" &&
          n <= 3
        ) {
          const box = await page.locator(".todoapp").boundingBox();
          await page.screenshot({
            path: "docs/assets/" + framework + "-" + variant + "-" + n + ".png",
            clip: {
              x: box.x - 16,
              y: box.y - 14,
              width: box.width + 32,
              height: box.height + 40,
            },
          });
        }
        if (state.match) return true;
        if (n < limit) await page.keyboard.press("Tab");
      }
      return false;
    }
    assert.ok(await reach(".new-todo"), "Cannot reach new task input");
    await page.keyboard.type("Book a desk");
    await page.keyboard.press("Enter");
    await row.waitFor();
    assert.equal(await row.count(), 1);
    assert.equal(
      (await row.locator("label").innerText()).trim(),
      "Book a desk",
    );
    const initialDisplay = await del.evaluate(
      (el) => getComputedStyle(el).display,
    );
    let reached = true,
      passed = false,
      display = initialDisplay;
    if (journey === "mouse") {
      await row.hover();
      display = await del.evaluate((el) => getComputedStyle(el).display);
      await del.click();
      await row.waitFor({ state: "detached" });
      passed = (await row.count()) === 0;
    } else if (journey === "delete") {
      reached = await reach(".todo-list .destroy");
      display = await del.evaluate((el) => getComputedStyle(el).display);
      if (reached) {
        await page.keyboard.press("Enter");
        await row.waitFor({ state: "detached" });
      }
      passed = reached && (await row.count()) === 0;
    } else if (journey === "complete") {
      reached = await reach(".todo-list .toggle");
      if (reached) await page.keyboard.press("Space");
      passed =
        reached &&
        (await row.locator(".toggle").isChecked()) &&
        (await row.evaluate((el) => el.classList.contains("completed")));
    }
    assert.deepEqual(errors, []);
    return {
      framework,
      variant,
      journey,
      initialDisplay,
      display,
      reached,
      passed,
      remaining: await row.count(),
      trail,
    };
  } finally {
    await page.close();
  }
}
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
  });
  output.chromium = browser.version();
  try {
    for (const framework of ["javascript-es5", "jquery"])
      for (const variant of ["upstream", "focus-within"])
        for (const journey of ["mouse", "complete", "delete"]) {
          const runs = [];
          for (let n = 0; n < repeats; n++)
            runs.push(
              await test(
                browser,
                framework,
                variant,
                journey,
                !modelRun && n === 0,
              ),
            );
          const summary = {
            ...runs[0],
            passes: runs.filter((r) => r.passed).length,
            consistent: runs.every(
              (r) => JSON.stringify(r) === JSON.stringify(runs[0]),
            ),
          };
          output.results.push(summary);
          console.log(
            framework,
            variant,
            journey,
            summary.passes,
            summary.trail.slice(0, 5),
          );
        }
  } finally {
    await browser.close();
  }
  if (modelRun) {
    assert.ok(
      output.results.every(
        (r) =>
          r.consistent &&
          r.passes ===
            (r.journey === "delete" && r.variant === "upstream" ? 0 : repeats),
      ),
      "Patch did not meet all acceptance checks",
    );
    fs.writeFileSync(
      "artifacts/model-validation.json",
      JSON.stringify({ suggestion, ...output }, null, 2) + "\n",
    );
  } else
    fs.writeFileSync(
      "docs/todomvc-results.json",
      JSON.stringify(output, null, 2) + "\n",
    );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
