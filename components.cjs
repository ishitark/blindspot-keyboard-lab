const fs = require("node:fs");
const tab = "@github/tab-container-element",
  dialog = "@github/details-dialog-element";
function fixture(pkg, title, markup) {
  const file =
    "node_modules/" + pkg + "/dist/" + (pkg === tab ? "bundle.js" : "index.js");
  return `<!doctype html><html lang=en><title>${title}</title><style>body{font:17px system-ui;color:#17243a;background:#f4f6fa;margin:18px}h1{font-size:20px}button,summary{font:inherit;background:white;border:1px solid #667891;border-radius:6px;padding:7px}button[aria-selected=true]{background:#233778;color:white}:focus-visible{outline:3px solid #bd4604;outline-offset:2px}details-dialog,[role=tabpanel]{display:block;padding:12px} [hidden]{display:none}</style><main><h1>${title}</h1>${markup}</main><script type=module>${fs.readFileSync(file, "utf8")}</script></html>`;
}
const tabs = fixture(
  tab,
  "Account settings",
  '<tab-container><div role=tablist aria-label="Settings"><button role=tab id=one aria-selected=true>Profile</button> <button role=tab id=two tabindex=-1>Security</button></div><div role=tabpanel aria-labelledby=one>Profile details</div><div role=tabpanel aria-labelledby=two hidden>Recovery options</div></tab-container>',
);
const box = fixture(
  dialog,
  "Review changes",
  '<details><summary>Review</summary><details-dialog aria-label="Confirm"><button data-close-dialog>Close</button></details-dialog></details>',
);
function regression(pkg, title, html, keys, selector, metric, expected, key) {
  return {
    title,
    html,
    keys,
    selector,
    metric,
    expected,
    component: pkg + "@" + require("./package.json").devDependencies[pkg],
    ready: pkg === tab ? "tab-container" : "details-dialog",
    mutation: `window.addEventListener('keydown',e=>{if(e.key==='${key}'){e.preventDefault();e.stopImmediatePropagation()}},true)`,
    fix:
      "Remove the host page’s interception of " +
      key +
      ". This is an injected integration fault, not an upstream bug.",
  };
}
module.exports = [
  regression(
    tab,
    "Switch account tabs",
    tabs,
    ["Tab", "ArrowRight"],
    "#two",
    "aria-selected",
    "true",
    "ArrowRight",
  ),
  regression(
    dialog,
    "Exit a review dialog",
    box,
    ["Tab", "Enter", "Escape"],
    "details",
    "open",
    null,
    "Escape",
  ),
];
