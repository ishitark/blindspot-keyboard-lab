"use strict";
// Reads data only. The same bundled parser powers the browser workspace.
const fs = require("node:fs"),
  path = require("node:path");
global.window = {};
require("./docs/assets/inspector.js");
const encode = (s) =>
  String(s)
    .replaceAll("%", "%25")
    .replaceAll("\r", "%0D")
    .replaceAll("\n", "%0A")
    .replaceAll(":", "%3A")
    .replaceAll(",", "%2C");
function scan(root, name, strict) {
  if (
    typeof name !== "string" ||
    !name ||
    path.isAbsolute(name) ||
    /[\x00-\x1f]/.test(name) ||
    !/.+\.html?$/i.test(name)
  )
    throw Error("Provide one relative .html or .htm path");
  if (!["true", "false"].includes(strict))
    throw Error("Use true or false for fail-on-findings");
  const dir = fs.realpathSync(root),
    file = fs.realpathSync(path.resolve(dir, name)),
    relative = path.relative(dir, file);
  if (
    relative.startsWith(".." + path.sep) ||
    path.isAbsolute(relative) ||
    relative !== name
  )
    throw Error("Use a normalized path inside the checkout without symlinks");
  const stat = fs.statSync(file);
  if (!stat.isFile() || stat.size > 500000)
    throw Error("Expected a regular HTML file up to 500,000 bytes");
  const src = new TextDecoder("utf-8", { fatal: true }).decode(
    fs.readFileSync(file),
  );
  const { issues, controls } = window.scanMarkup(src);
  console.log(
    "BlindSpot reviewed " +
      controls +
      " estimated tab stops. " +
      issues.length +
      " static findings. Runtime behavior still needs testing.",
  );
  for (const item of issues.slice(0, 20)) {
    const label = encode(item.title + " · " + item.tag);
    console.log(
      process.env.GITHUB_ACTIONS === "true"
        ? "::" +
            (strict === "true" ? "error" : "warning") +
            " file=" +
            encode(relative) +
            ",line=" +
            item.line +
            ",title=BlindSpot::" +
            label
        : "Line " + item.line + " · " + label,
    );
  }
  if (issues.length > 20) console.log("Showing the first 20 findings.");
  if (process.env.GITHUB_OUTPUT)
    fs.appendFileSync(
      process.env.GITHUB_OUTPUT,
      "findings=" + issues.length + "\n",
    );
  return strict === "true" && issues.length ? 1 : 0;
}
try {
  const action = process.env.REVIEW_FILE !== undefined;
  process.exitCode = scan(
    process.env.GITHUB_WORKSPACE || process.cwd(),
    action ? process.env.REVIEW_FILE : process.argv[2],
    action
      ? process.env.REVIEW_STRICT
      : process.argv.includes("--strict")
        ? "true"
        : "false",
  );
} catch {
  console.error(
    "Review could not run. Check the relative HTML path, UTF-8 encoding, 500 KB limit and strict option.",
  );
  process.exitCode = 2;
}
