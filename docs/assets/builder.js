"use strict";
const el = (id) => document.getElementById(id);
const form = el("settings");
const example = {
  start: "#after-list",
  end: "#remove-middle",
  presses: 3,
  key: "Shift+Tab",
};
function generate(config) {
  const demo = JSON.stringify(config) === JSON.stringify(example);
  const code = `// BlindSpot • call checkFocus(page) on a prepared Playwright test page.
const assert = require("node:assert/strict");
const config = ${JSON.stringify(config, null, 2)};

async function checkFocus(page) {
  const start = page.locator("css=" + config.start);
  const end = page.locator("css=" + config.end);
  await start.waitFor({ state: "visible", timeout: 5000 });
  assert.equal(await end.count(), 1, "Expected exactly one target");
  await page.mouse.move(0, 0);
  await start.focus();
  const focused = node => node === node.ownerDocument.activeElement;
  assert.ok(await start.evaluate(focused), "Starting control did not receive focus");
  for (let i = 0; i < config.presses; i++) {
    await page.keyboard.press(config.key);
  }
  assert.ok(await end.evaluate(focused), "Target missed after " + config.presses + " × " + config.key);
}
module.exports = checkFocus;
`;
  return (
    code +
    (demo
      ? `
if (require.main === module) (async () => {
  const { chromium } = require("playwright");
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  try {
    const page = await browser.newPage();
    await page.setContent('<input type="checkbox"><button>First</button>' +
      '<input type="checkbox"><button id="remove-middle">Middle</button>' +
      '<input type="checkbox"><button>Last</button><button id="after-list">End</button>');
    if (process.argv.includes("--broken")) {
      await page.addStyleTag({ content: "#remove-middle { display: none }" });
    }
    await checkFocus(page);
    console.log("PASS • target reached");
  } finally { await browser.close(); }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
`
      : `
if (require.main === module) {
  console.error("Import this check into your Playwright test and call it with a prepared page.");
  process.exitCode = 2;
}
`)
  );
}
function update() {
  const config = {
    start: el("origin").value.trim(),
    end: el("destination").value.trim(),
    presses: el("count").valueAsNumber,
    key: el("key").value,
  };
  const valid =
    form.checkValidity() &&
    config.start &&
    config.end &&
    config.start !== config.end;
  el("hint").textContent = valid
    ? JSON.stringify(config) === JSON.stringify(example)
      ? "Example ready · includes a passing and a failing fixture"
      : "Custom check · import it into your Playwright test"
    : "Enter two different selectors and 1–50 whole presses.";
  el("code").value = valid ? generate(config) : "";
  el("save").disabled = el("copy").disabled = !valid;
  el("status").textContent = "";
}
form.oninput = update;
form.onreset = () => setTimeout(update, 0);
el("clear").onclick = () => {
  el("origin").value = el("destination").value = "";
  update();
  el("origin").focus();
};
form.onsubmit = (e) => {
  e.preventDefault();
  update();
  if (!el("code").value) return;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([el("code").value], { type: "text/plain" }),
  );
  a.download = "focus-check.cjs";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  el("status").textContent =
    "Download requested. See the run instructions below.";
};
el("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(el("code").value);
    el("status").textContent = "Copied";
  } catch {
    el("code").select();
    el("status").textContent = "Use your device’s copy command.";
  }
};
update();
