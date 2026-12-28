const fs = require("node:fs");
const nav = fs
  .readFileSync("docs/workspace.html", "utf8")
  .match(/<nav>[\s\S]*?<\/nav>/)[0];
for (const [source, target] of [
  ["BlindSpot.html", "replay.html"],
  ["report.html", "audit.html"],
]) {
  const sourceHTML = fs.readFileSync(source, "utf8");
  const header = nav
    .replace(
      'class="current" href="workspace.html" aria-current="page"',
      'href="workspace.html"',
    )
    .replace(
      'href="' + target + '"',
      'class="current" aria-current="page" href="' + target + '"',
    );
  const links = '<div class="global">' + header + "</div>";
  const css = `<style>
 @font-face{font-family:Manrope;src:url(assets/manrope.woff2)}
 body{font-family:Manrope,system-ui;background:#f6f7fb;color:#171a2c}
 .global{background:#fff;border-bottom:1px solid #e1e3ed}.global nav,.global .brand,.global .links{display:flex;align-items:center;gap:12px}.global nav{max-width:1232px;margin:auto;padding:0 36px;border:none;height:74px;justify-content:space-between}.global .brand{font-size:23px;font-weight:850;letter-spacing:-1px}.global a{text-decoration:none;color:inherit;font-weight:700}.global a:hover{text-decoration:underline;color:#4938ca}.global .links{gap:28px;font-size:14px;color:#585f77}.global .links a{line-height:72px}.global a.current{color:#4834ce;box-shadow:inset 0 -3px #5141df}.global .git{border:1px solid #d7dbe7;border-radius:9px;padding:10px 16px;font-size:14px}
 @media(max-width:980px){.global nav{height:auto;padding:12px 14px 0;flex-wrap:wrap}.global .links{order:3;width:100%;overflow:auto;gap:15px}.global .links a{line-height:42px;white-space:nowrap}}
 </style>`;
  const label =
    target === "replay.html"
      ? '<div class="row"><small>REPLAY LAB · RECORDED RUNS</small><button id=download>Export evidence ↓</button></div>'
      : "<div><small>BENCHMARKS · PLAYWRIGHT + AXE</small></div>";
  fs.writeFileSync(
    "docs/" + target,
    sourceHTML.replace(
      /<main><nav>.*?<\/nav>/,
      () => css + links + "<main>" + label,
    ),
  );
}
const directions = JSON.parse(fs.readFileSync("docs/directions.json", "utf8"));
require("node:assert/strict").deepEqual(
  directions.results,
  JSON.parse(fs.readFileSync("docs/firefox.json", "utf8")).results,
  "Browser paths differ. Update the shared comparison before publishing.",
);
fs.writeFileSync(
  "docs/assets/directions.js",
  "const directionEvidence = " + JSON.stringify(directions) + ";\n",
);
