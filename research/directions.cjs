// Use the same pinned local TodoMVC distributions as todomvc.cjs.
const { chromium, firefox } = require("playwright"),
  fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const { revision, patch } = require("../docs/todomvc-results.json");
const styles = {
  original: "",
  focus: patch,
  visible: ".todo-list li .destroy { display: block; }",
};
async function run(browser, framework, mode, reverse) {
  const folder = path.resolve(process.argv[2], "examples", framework, "dist");
  const p = await browser.newPage({ serviceWorkers: "block" });
  try {
    p.setDefaultTimeout(3000);
    await p.route("**/*", (r) => {
      const url = new URL(r.request().url()),
        name = url.pathname.slice(1);
      if (
        url.origin === "https://fixture.test" &&
        /^[a-z0-9.-]+\.(js|html|css)$/.test(name) &&
        fs.existsSync(path.join(folder, name))
      )
        return r.fulfill({ path: path.join(folder, name) });
      return r.abort();
    });
    await p.goto("https://fixture.test/index.html");
    if (styles[mode]) await p.addStyleTag({ content: styles[mode] });
    const field = p.locator(".new-todo"),
      rows = p.locator(".todo-list li"),
      labels = rows.locator("label");
    for (const task of ["First", "Middle", "Last"]) {
      await field.fill(task);
      await field.press("Enter");
    }
    assert.deepEqual(await labels.allTextContents(), [
      "First",
      "Middle",
      "Last",
    ]);
    await p.mouse.move(0, 0);
    await (reverse ? p.locator(".filters a").first() : field).focus();
    const describe = () =>
      p.evaluate(() => {
        const el = document.activeElement,
          row = el.closest(".todo-list li");
        if (row)
          return (
            row.querySelector("label").textContent +
            " " +
            (el.matches(".destroy") ? "delete" : "toggle")
          );
        return el.matches(".new-todo")
          ? "input"
          : el.matches(".filters a")
            ? "filter"
            : el.matches(".toggle-all")
              ? "toggle all"
              : el.localName;
      });
    const trace = [await describe()];
    for (let i = 0; i < 12; i++) {
      await p.keyboard.press(reverse ? "Shift+Tab" : "Tab");
      const here = await describe();
      trace.push(here);
      if (here === "Middle delete") {
        await p.keyboard.press("Enter");
        await rows.nth(2).waitFor({ state: "detached" });
        break;
      }
      if (here === (reverse ? "input" : "filter")) break;
    }
    const remaining = await labels.allTextContents(),
      deleted = trace.includes("Middle delete");
    assert.deepEqual(
      remaining,
      deleted ? ["First", "Last"] : ["First", "Middle", "Last"],
    );
    return {
      framework,
      mode,
      direction: reverse ? "reverse" : "forward",
      trace,
      deleted,
      remaining,
      focusAfter: deleted ? await describe() : null,
    };
  } finally {
    await p.close();
  }
}
(async () => {
  const ff = process.argv.includes("--firefox");
  const b = ff
    ? await firefox.launch()
    : await chromium.launch({
        executablePath: process.env.CHROME || undefined,
      });
  try {
    const results = [];
    for (const framework of ["javascript-es5", "jquery"])
      for (const mode of Object.keys(styles))
        for (const reverse of [false, true]) {
          const result = await run(b, framework, mode, reverse);
          console.log(mode, result.trace.join(" > "), result.focusAfter);
          results.push(result);
        }
    fs.writeFileSync(
      ff ? "docs/firefox.json" : "docs/directions.json",
      JSON.stringify(
        { revision, browser: b.version(), styles, results },
        null,
        2,
      ) + "\n",
    );
  } finally {
    await b.close();
  }
})();
