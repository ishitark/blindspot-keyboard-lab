const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
  });
  try {
    const page = await browser.newPage();
    await page.route("**/*", (r) => r.abort());
    await page.goto("about:blank");
    await page.setContent(
      '<!doctype html><html lang=en><title>Grant application</title><main><h1>Study grant</h1><button id=target>Start application</button><p role=status id=result></p></main><script>document.querySelector("#target").onclick=()=>document.querySelector("#result").textContent="Started"</script></html>',
    );
    await page.keyboard.press("Tab");
    assert.equal(
      await page
        .locator("#target")
        .evaluate((el) => el === document.activeElement),
      true,
      "Tab missed target",
    );
    await page.keyboard.press("Enter");
    assert.equal(
      await page.locator("#result").innerText(),
      "Started",
      "Keyboard action failed",
    );
    await page.goto("about:blank");
    await page.setContent(
      '<!doctype html><html lang=en><title>Grant application</title><main><h1>Study grant</h1><button id=target>Start application</button><p role=status id=result></p></main><script>document.querySelector("#target").onclick=()=>document.querySelector("#result").textContent="Started"</script></html>',
    );
    await page.keyboard.press("Tab");
    assert.equal(
      await page
        .locator("#target")
        .evaluate((el) => el === document.activeElement),
      true,
      "Tab missed target",
    );
    await page.keyboard.press("Space");
    assert.equal(
      await page.locator("#result").innerText(),
      "Started",
      "Keyboard action failed",
    );
    await page.goto("about:blank");
    await page.setContent(
      '<!doctype html><html lang=en><title>Grant application</title><main><h1>Study grant</h1><button id=target>Start application</button><p role=status id=result></p></main><script>document.querySelector("#target").onclick=()=>document.querySelector("#result").textContent="Started"</script></html>',
    );
    await page.keyboard.press("Tab");
    assert.equal(
      await page
        .locator("#target")
        .evaluate((el) => el === document.activeElement),
      true,
      "Tab missed target",
    );
    await page.goto("about:blank");
    await page.setContent(
      '<!doctype html><html lang=en><title>Grant application</title><main><h1>Study grant</h1><button id=target>Start application</button><p role=status id=result></p></main><script>document.querySelector("#target").onclick=()=>document.querySelector("#result").textContent="Started"</script></html>',
    );
    assert.equal(
      await page
        .getByRole("button", { name: "Start application", exact: true })
        .and(page.locator("#target"))
        .count(),
      1,
      "Button name changed",
    );
    await page.goto("about:blank");
    await page.setContent(
      '<!doctype html><html lang=en><title>Grant application</title><main><h1>Study grant</h1><button id=target>Start application</button><p role=status id=result></p></main><script>document.querySelector("#target").onclick=()=>document.querySelector("#result").textContent="Started"</script></html>',
    );
    assert.equal(
      await page
        .locator("#result")
        .evaluate(
          (el) =>
            el.getAttribute("role") === "status" ||
            ["polite", "assertive"].includes(el.getAttribute("aria-live")),
        ),
      true,
      "Missing status semantics",
    );
    await page.goto("about:blank");
    await page.setContent(
      '<!doctype html><html lang=en><title>Grant application</title><main><h1>Study grant</h1><button id=target>Start application</button><p role=status id=result></p></main><script>document.querySelector("#target").onclick=()=>document.querySelector("#result").textContent="Started"</script></html>',
    );
    await page.keyboard.press("Tab");
    assert.equal(
      await page
        .locator("#target")
        .evaluate((el) => el === document.activeElement),
      true,
      "Tab missed target",
    );
    await page.keyboard.press("Enter");
    assert.equal(
      await page.locator("#result").innerText(),
      "Started",
      "Keyboard action failed",
    );
    await page.goto("about:blank");
    await page.setContent(
      '<!doctype html><html lang=en><title>Grant application</title><main><h1>Study grant</h1><button id=target>Start application</button><p role=status id=result></p></main><script>document.querySelector("#target").onclick=()=>document.querySelector("#result").textContent="Started"</script></html>',
    );
    await page.keyboard.press("Tab");
    assert.equal(
      await page
        .locator("#target")
        .evaluate((el) => el === document.activeElement),
      true,
      "Tab missed target",
    );
    await page.keyboard.press("Space");
    assert.equal(
      await page.locator("#result").innerText(),
      "Started",
      "Keyboard action failed",
    );
    await page.goto("about:blank");
    await page.setContent(
      '<!doctype html><html lang=en><title>Grant application</title><main><h1>Study grant</h1><button id=target>Start application</button><p role=status id=result></p></main><script>document.querySelector("#target").onclick=()=>document.querySelector("#result").textContent="Started"</script></html>',
    );
    await page.keyboard.press("Tab");
    assert.equal(
      await page
        .locator("#target")
        .evaluate((el) => el === document.activeElement),
      true,
      "Tab missed target",
    );
    await page.goto("about:blank");
    await page.setContent(
      '<!doctype html><html lang=en><title>Grant application</title><main><h1>Study grant</h1><button id=target>Start application</button><p role=status id=result></p></main><script>document.querySelector("#target").onclick=()=>document.querySelector("#result").textContent="Started"</script></html>',
    );
    assert.equal(
      await page
        .getByRole("button", { name: "Start application", exact: true })
        .and(page.locator("#target"))
        .count(),
      1,
      "Button name changed",
    );
    await page.goto("about:blank");
    await page.setContent(
      '<!doctype html><html lang=en><title>Grant application</title><main><h1>Study grant</h1><button id=target>Start application</button><p role=status id=result></p></main><script>document.querySelector("#target").onclick=()=>document.querySelector("#result").textContent="Started"</script></html>',
    );
    assert.equal(
      await page
        .locator("#result")
        .evaluate(
          (el) =>
            el.getAttribute("role") === "status" ||
            ["polite", "assertive"].includes(el.getAttribute("aria-live")),
        ),
      true,
      "Missing status semantics",
    );
    await page.goto("about:blank");
    await page.setContent(
      '<!doctype html><html lang=en><title>Grant application</title><main><h1>Study grant</h1><button id=target>Start application</button><p role=status id=result></p></main><script>document.querySelector("#target").onclick=()=>document.querySelector("#result").textContent="Started"</script></html>',
    );
    await page.keyboard.press("Tab");
    assert.equal(
      await page
        .locator("#target")
        .evaluate((el) => el === document.activeElement),
      true,
      "Tab missed target",
    );
    await page.keyboard.press("Enter");
    assert.equal(
      await page.locator("#result").innerText(),
      "Started",
      "Keyboard action failed",
    );
    await page.goto("about:blank");
    await page.setContent(
      '<!doctype html><html lang=en><title>Grant application</title><main><h1>Study grant</h1><button id=target>Start application</button><p role=status id=result></p></main><script>document.querySelector("#target").onclick=()=>document.querySelector("#result").textContent="Started"</script></html>',
    );
    await page.keyboard.press("Tab");
    assert.equal(
      await page
        .locator("#target")
        .evaluate((el) => el === document.activeElement),
      true,
      "Tab missed target",
    );
    await page.keyboard.press("Space");
    assert.equal(
      await page.locator("#result").innerText(),
      "Started",
      "Keyboard action failed",
    );
    await page.goto("about:blank");
    await page.setContent(
      '<!doctype html><html lang=en><title>Grant application</title><main><h1>Study grant</h1><button id=target>Start application</button><p role=status id=result></p></main><script>document.querySelector("#target").onclick=()=>document.querySelector("#result").textContent="Started"</script></html>',
    );
    await page.keyboard.press("Tab");
    assert.equal(
      await page
        .locator("#target")
        .evaluate((el) => el === document.activeElement),
      true,
      "Tab missed target",
    );
    await page.goto("about:blank");
    await page.setContent(
      '<!doctype html><html lang=en><title>Grant application</title><main><h1>Study grant</h1><button id=target>Start application</button><p role=status id=result></p></main><script>document.querySelector("#target").onclick=()=>document.querySelector("#result").textContent="Started"</script></html>',
    );
    assert.equal(
      await page
        .getByRole("button", { name: "Start application", exact: true })
        .and(page.locator("#target"))
        .count(),
      1,
      "Button name changed",
    );
    await page.goto("about:blank");
    await page.setContent(
      '<!doctype html><html lang=en><title>Grant application</title><main><h1>Study grant</h1><button id=target>Start application</button><p role=status id=result></p></main><script>document.querySelector("#target").onclick=()=>document.querySelector("#result").textContent="Started"</script></html>',
    );
    assert.equal(
      await page
        .locator("#result")
        .evaluate(
          (el) =>
            el.getAttribute("role") === "status" ||
            ["polite", "assertive"].includes(el.getAttribute("aria-live")),
        ),
      true,
      "Missing status semantics",
    );
    await page.goto("about:blank");
    await page.setContent(
      '<!doctype html><html lang=en><title>Grant application</title><main><h1>Study grant</h1><button id=target>Start application</button><p role=status id=result></p></main><script>document.querySelector("#target").onclick=()=>document.querySelector("#result").textContent="Started"</script></html>',
    );
    await page.keyboard.press("Tab");
    assert.equal(
      await page
        .locator("#target")
        .evaluate((el) => el === document.activeElement),
      true,
      "Tab missed target",
    );
    await page.keyboard.press("Enter");
    assert.equal(
      await page.locator("#result").innerText(),
      "Started",
      "Keyboard action failed",
    );
    await page.goto("about:blank");
    await page.setContent(
      '<!doctype html><html lang=en><title>Grant application</title><main><h1>Study grant</h1><button id=target>Start application</button><p role=status id=result></p></main><script>document.querySelector("#target").onclick=()=>document.querySelector("#result").textContent="Started"</script></html>',
    );
    await page.keyboard.press("Tab");
    assert.equal(
      await page
        .locator("#target")
        .evaluate((el) => el === document.activeElement),
      true,
      "Tab missed target",
    );
    await page.keyboard.press("Space");
    assert.equal(
      await page.locator("#result").innerText(),
      "Started",
      "Keyboard action failed",
    );
    await page.goto("about:blank");
    await page.setContent(
      '<!doctype html><html lang=en><title>Grant application</title><main><h1>Study grant</h1><button id=target>Start application</button><p role=status id=result></p></main><script>document.querySelector("#target").onclick=()=>document.querySelector("#result").textContent="Started"</script></html>',
    );
    await page.keyboard.press("Tab");
    assert.equal(
      await page
        .locator("#target")
        .evaluate((el) => el === document.activeElement),
      true,
      "Tab missed target",
    );
    await page.goto("about:blank");
    await page.setContent(
      '<!doctype html><html lang=en><title>Grant application</title><main><h1>Study grant</h1><button id=target>Start application</button><p role=status id=result></p></main><script>document.querySelector("#target").onclick=()=>document.querySelector("#result").textContent="Started"</script></html>',
    );
    assert.equal(
      await page
        .getByRole("button", { name: "Start application", exact: true })
        .and(page.locator("#target"))
        .count(),
      1,
      "Button name changed",
    );
    await page.goto("about:blank");
    await page.setContent(
      '<!doctype html><html lang=en><title>Grant application</title><main><h1>Study grant</h1><button id=target>Start application</button><p role=status id=result></p></main><script>document.querySelector("#target").onclick=()=>document.querySelector("#result").textContent="Started"</script></html>',
    );
    assert.equal(
      await page
        .locator("#result")
        .evaluate(
          (el) =>
            el.getAttribute("role") === "status" ||
            ["polite", "assertive"].includes(el.getAttribute("aria-live")),
        ),
      true,
      "Missing status semantics",
    );
    await page.goto("about:blank");
    await page.setContent(
      '<!doctype html><html lang=en><title>Grant application</title><main><h1>Study grant</h1><button id=target>Start application</button><p role=status id=result></p></main><script>document.querySelector("#target").onclick=()=>document.querySelector("#result").textContent="Started"</script></html>',
    );
    await page.keyboard.press("Tab");
    assert.equal(
      await page
        .locator("#target")
        .evaluate((el) => el === document.activeElement),
      true,
      "Tab missed target",
    );
    await page.keyboard.press("Enter");
    assert.equal(
      await page.locator("#result").innerText(),
      "Started",
      "Keyboard action failed",
    );
    await page.goto("about:blank");
    await page.setContent(
      '<!doctype html><html lang=en><title>Grant application</title><main><h1>Study grant</h1><button id=target>Start application</button><p role=status id=result></p></main><script>document.querySelector("#target").onclick=()=>document.querySelector("#result").textContent="Started"</script></html>',
    );
    await page.keyboard.press("Tab");
    assert.equal(
      await page
        .locator("#target")
        .evaluate((el) => el === document.activeElement),
      true,
      "Tab missed target",
    );
    await page.keyboard.press("Space");
    assert.equal(
      await page.locator("#result").innerText(),
      "Started",
      "Keyboard action failed",
    );
    await page.goto("about:blank");
    await page.setContent(
      '<!doctype html><html lang=en><title>Grant application</title><main><h1>Study grant</h1><button id=target>Start application</button><p role=status id=result></p></main><script>document.querySelector("#target").onclick=()=>document.querySelector("#result").textContent="Started"</script></html>',
    );
    await page.keyboard.press("Tab");
    assert.equal(
      await page
        .locator("#target")
        .evaluate((el) => el === document.activeElement),
      true,
      "Tab missed target",
    );
    await page.goto("about:blank");
    await page.setContent(
      '<!doctype html><html lang=en><title>Grant application</title><main><h1>Study grant</h1><button id=target>Start application</button><p role=status id=result></p></main><script>document.querySelector("#target").onclick=()=>document.querySelector("#result").textContent="Started"</script></html>',
    );
    assert.equal(
      await page
        .getByRole("button", { name: "Start application", exact: true })
        .and(page.locator("#target"))
        .count(),
      1,
      "Button name changed",
    );
    await page.goto("about:blank");
    await page.setContent(
      '<!doctype html><html lang=en><title>Grant application</title><main><h1>Study grant</h1><button id=target>Start application</button><p role=status id=result></p></main><script>document.querySelector("#target").onclick=()=>document.querySelector("#result").textContent="Started"</script></html>',
    );
    assert.equal(
      await page
        .locator("#result")
        .evaluate(
          (el) =>
            el.getAttribute("role") === "status" ||
            ["polite", "assertive"].includes(el.getAttribute("aria-live")),
        ),
      true,
      "Missing status semantics",
    );
    console.log("Passed 25 clean checks");
  } finally {
    await browser.close();
  }
})();
