const { chromium } = require("playwright"),
  fs = require("node:fs"),
  path = require("node:path");
const cases = require(path.resolve(process.argv[2] || "cases.cjs"));
const faults = {
  Enter:
    "el.addEventListener('keydown',e=>{if(e.key==='Enter')e.preventDefault()})",
  Space:
    "el.addEventListener('keydown',e=>{if(e.key===' ')e.preventDefault()})",
  Tab: "el.tabIndex=-1",
  Name: "el.textContent='';el.removeAttribute('aria-label');el.removeAttribute('aria-labelledby');el.removeAttribute('title')",
  Status: "status.removeAttribute('role');status.removeAttribute('aria-live')",
};
function generate(c, k) {
  const target = "page.locator(" + JSON.stringify(c.selector) + ")",
    output = "page.locator(" + JSON.stringify(c.status) + ")";
  const focus = `await page.keyboard.press('Tab')
assert.equal(await ${target}.evaluate(el=>el===document.activeElement),true,'Tab missed target')`;
  if (k === "Name")
    return `assert.equal(await page.getByRole('button',{name:${JSON.stringify(c.name)},exact:true}).and(${target}).count(),1,'Button name changed')`;
  if (k === "Status")
    return `assert.equal(await ${output}.evaluate(el=>el.getAttribute('role')==='status'||['polite','assertive'].includes(el.getAttribute('aria-live'))),true,'Missing status semantics')`;
  return (
    focus +
    (k === "Tab"
      ? ""
      : `
await page.keyboard.press('${k}')
assert.equal(await ${output}.innerText(),${JSON.stringify(c.expected)},'Keyboard action failed')`)
  );
}
async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
  });
  const rows = [],
    tests = [];
  try {
    for (const c of cases) {
      const page = await browser.newPage();
      page.setDefaultTimeout(2500);
      await page.route("**/*", (r) => r.abort());
      async function load(k) {
        await page.goto("about:blank");
        await page.setContent(c.html);
        if (k)
          await page.evaluate(
            ({ sel, out, code }) =>
              new Function("el", "status", code)(
                document.querySelector(sel),
                document.querySelector(out),
              ),
            { sel: c.selector, out: c.status, code: faults[k] },
          );
      }
      async function baseline(k) {
        await load(k);
        await page.addScriptTag({
          path: require.resolve("axe-core/axe.min.js"),
        });
        const axe = await page.evaluate(async () =>
          (await axe.run()).violations.map((v) => v.id),
        );
        await page.locator(c.selector).click();
        const click = (await page.locator(c.status).innerText()) === c.expected;
        let existing = true;
        if (c.test) {
          await load(k);
          existing = await c.test(page);
          if (typeof existing !== "boolean")
            throw Error("test must return boolean");
        }
        return { axe, click, existing };
      }
      const clean = await baseline();
      if (clean.axe.length || !clean.click || !clean.existing)
        throw Error("Baseline failed: " + c.name + JSON.stringify(clean));
      for (const k of Object.keys(faults)) {
        const code = generate(c, k),
          check = new Function(
            "page",
            "assert",
            "return (async()=>{" + code + "})()",
          );
        const assert = require("node:assert/strict");
        await load();
        await check(page, assert);
        const b = await baseline(k);
        await load(k);
        let caught = false;
        try {
          await check(page, assert);
        } catch (e) {
          if (e.code !== "ERR_ASSERTION") throw e;
          caught = true;
        }
        if (!caught) throw Error("Ineffective mutation: " + c.name + " " + k);
        const missed = !b.axe.length && b.click && b.existing;
        rows.push({ name: c.suite || c.name, k, ...b, missed, code, caught });
        tests.push({ html: c.html, code });
      }
      await page.close();
      console.log(c.name, rows.length);
    }
  } finally {
    await browser.close();
  }
  const data = JSON.stringify(rows).replaceAll("<", "\\u003c");
  fs.writeFileSync("results.json", JSON.stringify(rows, null, 2));
  fs.writeFileSync(
    "report.html",
    fs.readFileSync("template.html", "utf8").replace("/*DATA*/", () => data),
  );
  fs.writeFileSync(
    "verify.cjs",
    `const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME||undefined})
try{const page=await browser.newPage();await page.route('**/*',r=>r.abort())
${tests.map((t) => 'await page.goto("about:blank");await page.setContent(' + JSON.stringify(t.html) + ");\n" + t.code + ";").join("\n")}
console.log('Passed ${tests.length} clean checks')}finally{await browser.close()}})()`,
  );
  console.log(rows.filter((r) => r.missed).length, "missed of", rows.length);
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
