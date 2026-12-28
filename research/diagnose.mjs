import fs from "node:fs";
import path from "node:path";
const root = process.argv[2];
if (!root) throw new Error("Supply the path to the TodoMVC checkout.");
const trial = JSON.parse(fs.readFileSync("docs/todomvc-results.json", "utf8"));
const baseline = trial.results.filter(
  (r) => r.variant === "upstream" && r.framework === "javascript-es5",
);
const source = fs.readFileSync(
  path.join(root, "examples/javascript-es5/dist/index.css"),
  "utf8",
);
const rules = source.match(
  /\.todo-list li(?:[a-z-]*|:hover) \.destroy\s*\{[^}]*\}/g,
);
if (rules?.length !== 2) throw Error("Unexpected upstream style rules");
const prompt = [
  "You are reviewing a keyboard accessibility failure. The relevant markup is a list item with a checkbox, a label and a Delete button with class destroy. A mouse user hovers the row and clicks Delete. A keyboard user starts at the new task input, presses Tab to navigate, and would press Enter if Delete received focus.",
  "Actual source CSS:",
  ...rules,
  "Observed baseline results in Chromium:",
  JSON.stringify(
    baseline.map((r) => ({
      journey: r.journey,
      successes: r.passes,
      focus: r.trail,
    })),
  ),
  "Propose one additional CSS rule to reveal the button only while keyboard focus is in that row. Preserve the mouse rule. Return JSON with selector, display and a short reason. No Markdown.",
].join("\n");
const model = "qwen2.5-coder:7b";
const response = await fetch("http://127.0.0.1:11434/api/generate", {
  method: "POST",
  redirect: "error",
  signal: AbortSignal.timeout(150000),
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    model,
    prompt,
    stream: false,
    format: {
      type: "object",
      properties: {
        selector: { type: "string" },
        display: { type: "string" },
        reason: { type: "string" },
      },
      required: ["selector", "display", "reason"],
    },
    options: { temperature: 0, num_ctx: 3072, num_predict: 210 },
    keep_alive: 0,
  }),
});
if (!response.ok) throw Error("Local inference failed");
const result = JSON.parse((await response.json()).response);
console.log(result);
const selector = result.selector.trim().replace(/\s+/g, " ");
const accepted =
  /^\.todo-list li:focus-within (?:button)?\.destroy$/.test(selector) &&
  ["inline-block", "block", "flex"].includes(result.display);
if (!accepted)
  throw Error("Outside the narrow CSS validation grammar. No CSS executed.");
const experiment = {
  model,
  prompt,
  result,
  css: selector + " { display: " + result.display + "; }",
};
fs.mkdirSync("artifacts", { recursive: true });
fs.writeFileSync(
  "artifacts/suggestion.json",
  JSON.stringify(experiment, null, 2) + "\n",
);
