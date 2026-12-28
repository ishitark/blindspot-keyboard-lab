const fs = require("node:fs");
const source = fs.readFileSync("BlindSpot.html", "utf8");
fs.writeFileSync(
  "docs/replay.html",
  source
    .replace(
      "<button id=download>",
      '<a href="studio.html">Try live repair →</a><a href="demo.mp4">Watch demo</a><a href="https://github.com/ishitark/blindspot-keyboard-lab">GitHub</a><button id=download>',
    )
    .replace(
      "<footer>",
      '<p style="margin-top:14px"><a href="audit.html">Explore the five-suite mutation benchmark</a> · <a href="demo.srt">Download captions</a></p><footer>',
    ),
);
fs.copyFileSync("report.html", "docs/audit.html");
