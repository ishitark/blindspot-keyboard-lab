"use strict";
const el = (id) => document.getElementById(id);
function update() {
  const file = el("file").value;
  const valid =
    /^[A-Za-z0-9_.-][A-Za-z0-9_. /-]*\.html?$/i.test(file) &&
    file
      .split("/")
      .every((p) => p.trim() === p && p !== "" && p !== "." && p !== "..");
  el("warning").textContent = valid
    ? ""
    : "Use a relative .html or .htm path with letters, numbers, spaces, dots, hyphens or underscores. Omit ./ and ../";
  el("download").disabled = el("copy").disabled = !valid;
  el("status").textContent = "";
  el("workflow").value = valid
    ? `name: BlindSpot HTML review
on: [pull_request]
permissions:
  contents: read
jobs:
  keyboard:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          persist-credentials: false
      - uses: ishitark/blindspot-keyboard-lab@df792ac9aa9814c8a9d30bfd246039626568fa67
        with:
          file: '${file}'
          fail-on-findings: '${el("policy").value}'
`
    : "";
}
el("file").oninput = el("policy").onchange = update;
el("download").onclick = () => {
  update();
  if (!el("workflow").value) return;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([el("workflow").value], { type: "text/plain" }),
  );
  a.download = "blindspot.yml";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  el("status").textContent =
    "Save the file in .github/workflows/ and commit it to your repository.";
};
el("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(el("workflow").value);
    el("status").textContent = "Copied";
  } catch {
    el("workflow").select();
    el("status").textContent = "Use your device’s copy command.";
  }
};
update();
