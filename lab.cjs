const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  { chromium } = require("playwright");
const cases = [...require("./journeys.cjs"), ...require("./components.cjs")];
function generate(c) {
  const el = "page.locator(" + JSON.stringify(c.selector) + ")";
  const read =
    {
      text: el + ".innerText()",
      visible: el + ".isVisible()",
      checked: el + ".isChecked()",
      focus:
        'page.evaluate(()=>document.activeElement===document.body?"No control":document.activeElement.textContent.trim())',
      name:
        'page.getByRole("button",{name:' +
        JSON.stringify(c.expected) +
        ",exact:true}).count()",
    }[c.metric] || el + ".getAttribute(" + JSON.stringify(c.metric) + ")";
  return (
    c.keys
      .map(
        (k) =>
          "await page.keyboard.press(" +
          JSON.stringify(k) +
          ")" +
          (c.ready === "details-dialog" && k === "Enter"
            ? "\nawait page.waitForSelector('details[open] details-dialog:focus',{timeout:2000})"
            : ""),
      )
      .join("\n") +
    "\nassert.equal(await " +
    read +
    ", " +
    JSON.stringify(c.metric === "name" ? 1 : c.expected) +
    ")"
  );
}
(async () => {
  const browser = await chromium.launch({
      executablePath: process.env.CHROME || undefined,
    }),
    data = [];
  try {
    const page = await browser.newPage({
      viewport: { width: 412, height: 205 },
    });
    await page.route("**/*", (r) => r.abort());
    for (const c of cases) {
      const code = generate(c),
        frames = [],
        results = [];
      for (const broken of [false, true]) {
        async function load() {
          await page.goto("about:blank");
          await page.setContent(c.html);
          if (c.ready)
            await page.evaluate(
              (tag) => customElements.whenDefined(tag).then(() => true),
              c.ready,
            );
          if (broken)
            await page.evaluate(
              (m) =>
                new Function("target", m)(
                  document.querySelector("button,input"),
                ),
              c.mutation,
            );
        }
        await load();
        await page.addScriptTag({
          path: require.resolve("axe-core/axe.min.js"),
        });
        const scan = async () =>
          page.evaluate(async () =>
            (await axe.run()).violations.map((v) => v.id),
          );
        let before = await scan(),
          shots = [];
        for (const key of ["", ...c.keys]) {
          if (key) await page.keyboard.press(key);
          if (c.ready === "details-dialog" && key === "Enter")
            await page.waitForSelector("details[open] details-dialog:focus", {
              timeout: 2000,
            });
          if (c.ready === "details-dialog" && key === "Enter")
            assert.equal(
              await page.locator("details").evaluate((el) => el.open),
              true,
            );
          shots.push({
            img: (await page.screenshot()).toString("base64"),
            focus: await page.evaluate(() =>
              document.activeElement === document.body
                ? "No control"
                : document.activeElement.labels?.[0]?.textContent.trim() ||
                  document.activeElement.textContent.trim() ||
                  "Unnamed control",
            ),
          });
        }
        frames.push(shots);
        let after = await scan();
        await load();
        let actual = c.metric === "name" ? 1 : c.expected,
          failed = false;
        try {
          await new Function(
            "page",
            "assert",
            "return (async()=>{" + code + "})()",
          )(page, assert);
        } catch (e) {
          if (e.code !== "ERR_ASSERTION") throw e;
          failed = true;
          actual = e.actual;
        }
        assert.equal(failed, broken, c.title);
        results.push({ before, after, actual });
      }
      data.push({
        component: c.component || "Synthetic fixture",
        title: c.title,
        keys: c.keys,
        metric: c.metric,
        fix: c.fix,
        code,
        frames,
        results,
      });
      console.log(c.title, results);
    }
  } finally {
    await browser.close();
  }
  fs.writeFileSync(
    "evidence.json",
    JSON.stringify(
      data.map(({ frames, ...r }) => r),
      null,
      2,
    ),
  );
  fs.writeFileSync("captures.json", JSON.stringify(data));
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
