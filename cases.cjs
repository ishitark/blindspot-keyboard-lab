// Controlled comparison: the same UI, five progressively stronger suites.
const html =
  '<!doctype html><html lang=en><title>Grant application</title><main><h1>Study grant</h1><button id=target>Start application</button><p role=status id=result></p></main><script>document.querySelector("#target").onclick=()=>document.querySelector("#result").textContent="Started"</script></html>';
module.exports = [
  "Click + axe",
  "Add tab order",
  "Add Enter",
  "Add Space",
  "Add status semantics",
].map((suite, i) => ({
  suite,
  html,
  name: "Start application",
  selector: "#target",
  status: "#result",
  expected: "Started",
  async test(page) {
    if (!i) return true;
    await page.keyboard.press("Tab");
    if (
      !(await page
        .locator("#target")
        .evaluate((e) => e === document.activeElement))
    )
      return false;
    for (const key of ["Enter", "Space"].slice(0, i - 1)) {
      await page.locator("#result").evaluate((e) => (e.textContent = ""));
      await page.keyboard.press(key);
      if ((await page.locator("#result").innerText()) !== "Started")
        return false;
    }
    return (
      i < 4 || (await page.locator("#result").getAttribute("role")) === "status"
    );
  },
}));
