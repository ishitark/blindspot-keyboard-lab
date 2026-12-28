// Only trusted, local HTML. Do not use this harness as a sandbox for untrusted code.
const fs = require("node:fs"),
  path = require("node:path"),
  { chromium } = require("playwright"),
  { parse } = require("parse5");
const file = process.argv[2],
  useAI = process.argv.includes("--ai"),
  dir = path.resolve(
    process.argv[3]?.startsWith("--")
      ? "artifacts"
      : process.argv[3] || "artifacts",
  );
async function probe(page, html) {
  async function reset() {
    await page.goto("about:blank");
    await page.setContent(html, { timeout: 5000 });
    await page.evaluate(() => {
      window.__blindspotClicks = [];
      document.addEventListener(
        "click",
        (e) =>
          window.__blindspotClicks.push(
            [...document.querySelectorAll("button")].indexOf(
              e.target.closest("button"),
            ),
          ),
        true,
      );
      document.addEventListener("submit", (e) => e.preventDefault(), true);
    });
  }
  await reset();
  const buttons = page.locator("button"),
    count = await buttons.count(),
    rows = [];
  if (count > 30) throw Error("Use a smaller fixture (up to 30 buttons).");
  for (let i = 0; i < count; i++) {
    await reset();
    const el = buttons.nth(i);
    if (!(await el.isVisible()) || !(await el.isEnabled())) continue;
    const r = await el.evaluate((e) => ({
      controlId: e.id || null,
      label: e.getAttribute("aria-label") || e.innerText || "(unnamed)",
      managed: Boolean(
        e.closest(
          '[role="tab"],[role="tablist"],[role="menu"],[role="menubar"],[role="toolbar"],[role="grid"],[role="tree"],[role="listbox"],[role="radiogroup"],[role="menuitem"],[role="option"],[role="radio"]',
        ),
      ),
    }));
    r.index = i;
    r.actions = {};
    for (const key of ["click", "Enter", "Space"]) {
      await reset();
      if (key === "click") await el.click();
      else {
        let reached = false;
        for (let j = 0; j < 60; j++) {
          await page.keyboard.press("Tab");
          if (await el.evaluate((e) => e === document.activeElement)) {
            reached = true;
            break;
          }
        }
        if (!reached) {
          r.actions[key] = "unreached";
          continue;
        }
        await page.keyboard.press(key);
      }
      const hits = await page.evaluate(
        (i) => window.__blindspotClicks?.filter((n) => n === i).length,
        i,
      );
      r.actions[key] = hits === 1 ? "pass" : hits === 0 ? "blocked" : "review";
    }
    rows.push(r);
  }
  if (!rows.length) throw Error("No visible enabled native buttons.");
  return rows;
}
function nodes(src) {
  const found = [];
  function visit(n) {
    if (n.tagName === "button") found.push(n);
    for (const child of n.childNodes || []) visit(child);
  }
  visit(parse(src, { sourceCodeLocationInfo: true }));
  return found;
}
function choices(el, row) {
  const attrs = Object.fromEntries(el.attrs.map((a) => [a.name, a.value]));
  const options = [];
  if (attrs.tabindex === "-1" && row.actions.Enter === "unreached")
    options.push("tabindex");
  for (const a of ["onkeydown", "onkeypress", "onkeyup"]) {
    const v = attrs[a] || "";
    if (
      /^\s*(?:if\s*\(\s*event\.key\s*===?\s*(['"])(?:Enter| |Space)\1\s*\)\s*)?(?:event\.preventDefault\(\)|return false)\s*;?\s*$/.test(
        v,
      )
    )
      options.push(a);
  }
  return options;
}
async function suggest(row, options) {
  const prompt =
    "Choose one HTML attribute to remove to restore keyboard button activation, or review if uncertain. Reply JSON with attribute and one short plain-English reason, no markup. Only these values allowed: " +
    JSON.stringify([...options, "review"]) +
    ". Evidence: " +
    JSON.stringify(row.actions) +
    ". The tabindex candidate excludes tab focus. Inline key handler candidates cancel default actions.";
  const resp = await fetch("http://127.0.0.1:11434/api/generate", {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(120000),
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "qwen2.5-coder:7b",
      prompt,
      format: {
        type: "object",
        properties: {
          attribute: { type: "string", enum: [...options, "review"] },
          reason: { type: "string" },
        },
        required: ["attribute", "reason"],
      },
      stream: false,
      keep_alive: 0,
      options: { temperature: 0, num_ctx: 2048, num_predict: 128 },
    }),
  });
  if (!resp.ok)
    throw Error(
      "Local model unavailable. Install qwen2.5-coder:7b or omit --ai.",
    );
  const obj = JSON.parse((await resp.json()).response);
  return {
    attribute: options.includes(obj.attribute) ? obj.attribute : "review",
    reason: String(obj.reason).slice(0, 350),
  };
}
const bad = (r) => Object.values(r.actions).some((x) => x !== "pass");
async function main() {
  if (!file)
    throw Error(
      "Usage: node repair.cjs trusted.html [new-output-folder] [--ai]",
    );
  const original = fs.readFileSync(file, "utf8");
  if (fs.existsSync(dir) && fs.readdirSync(dir).length)
    throw Error("Choose a new or empty output directory.");
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
  });
  try {
    const page = await browser.newPage({ serviceWorkers: "block" });
    page.setDefaultTimeout(3000);
    await page.route("**/*", (r) => r.abort());
    const before = await probe(page, original),
      edits = [],
      proposals = [],
      elements = nodes(original);
    for (const r of before.filter(bad)) {
      const el = elements[r.index];
      if (!el || !el.sourceCodeLocation?.attrs || r.actions.click !== "pass")
        continue;
      if (r.managed) {
        proposals.push({
          index: r.index,
          attribute: "review",
          reason:
            "Managed widget: test its arrow-key and selection behavior. A skipped Tab stop may be intentional.",
        });
        continue;
      }
      const options = choices(el, r);
      if (!options.length) continue;
      const pick = useAI
        ? await suggest(r, options)
        : {
            attribute: options[0],
            reason:
              options[0] === "tabindex"
                ? "Restore sequential keyboard focus."
                : "Remove the simple handler that cancels native activation.",
          };
      proposals.push({
        index: r.index,
        ...pick,
        ...(useAI ? { model: "qwen2.5-coder:7b" } : {}),
      });
      if (!options.includes(pick.attribute)) continue;
      const loc = el.sourceCodeLocation.attrs[pick.attribute];
      if (loc)
        edits.push({
          start: loc.startOffset,
          end: loc.endOffset,
          removed: original.slice(loc.startOffset, loc.endOffset),
        });
    }
    let candidate = original;
    for (const edit of edits.sort((a, b) => b.start - a.start))
      candidate = candidate.slice(0, edit.start) + candidate.slice(edit.end);
    const after = await probe(page, candidate);
    const same =
      before.length === after.length &&
      before.every(
        (r, i) =>
          r.index === after[i].index &&
          r.label === after[i].label &&
          r.controlId === after[i].controlId,
      );
    const verified = !!edits.length && same && after.every((r) => !bad(r));
    const outcome = verified
      ? "verified"
      : before.some(bad) || !same || after.some(bad)
        ? "review"
        : "clean";
    const strip = (rows) => rows.map(({ managed, ...rest }) => rest);
    const report = {
      version: 1,
      mode:
        useAI && proposals.some((p) => p.model)
          ? "Local Qwen 2.5 Coder 7B"
          : "Rules",
      outcome,
      before: strip(before),
      after: strip(after),
      proposals,
      edits,
    };
    if (process.env.BLINDSPOT_PROJECT)
      report.memory = (await import("./memory.mjs")).remember(
        process.env.BLINDSPOT_PROJECT,
        report,
      );
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      path.join(dir, "report.json"),
      JSON.stringify(report, null, 2),
    );
    if (verified) fs.writeFileSync(path.join(dir, "candidate.html"), candidate);
    const tests = `const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs");\n${probe.toString()}\n;(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||undefined});try{const p=await b.newPage({serviceWorkers:"block"});p.setDefaultTimeout(3000);await p.route("**/*",r=>r.abort());const rows=await probe(p,fs.readFileSync(process.argv[2],"utf8"));assert.deepEqual(rows.map(r=>[r.index,r.label,r.controlId]),${JSON.stringify(before.map((r) => [r.index, r.label, r.controlId]))});for(const row of rows)assert.deepEqual(row.actions,{click:"pass",Enter:"pass",Space:"pass"},row.label);console.log("Activation checks passed")}finally{await b.close()}})()`;
    fs.writeFileSync(path.join(dir, "regression.cjs"), tests);
    console.log(JSON.stringify(report));
    if (outcome === "review") process.exitCode = 1;
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 2;
});
