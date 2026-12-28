const assert = require("node:assert/strict");
global.window = {};
require("./docs/assets/inspector.js");
const scan = window.scanMarkup;
const pass = [
  '<label for="account">Account</label><input id="account">',
  "<label>Address<input></label>",
  "<fieldset disabled><button>Off</button></fieldset>",
  '<span id="id">Next</span><button aria-labelledby="id"></button>',
  '<button aria-label="Close"><svg></svg></button>',
  '<div inert><button tabindex="-1"></button></div>',
  '<div role="tablist"><button role="tab" tabindex="-1">Security</button></div>',
  '<button><img alt="Open" src="open.svg"></button>',
  '<button hidden tabindex="-1">Back</button>',
  '<button aria-label="Next" tabindex="0"></button><img alt="">',
  '<input type="HIDDEN"><img role="presentation">',
  '<a href="/help">Help</a><summary>Details</summary>',
];
for (const s of pass) assert.deepEqual(scan(s).issues, [], s);
const flagged = [
  ['<button aria-labelledby="bad">Next</button>', "Broken label reference"],
  [
    "<button id=x>OK</button><button id=x>Next</button>",
    "Duplicate control ID",
  ],
  [
    '<button><span aria-hidden="true">×</span></button>',
    "Check the accessible name",
  ],
  ['<input placeholder="Name">', "Check the accessible name"],
  ['<img src="x">', "Image needs a text alternative"],
  ['<div onclick="go()">Next</div>', "Click-only control"],
  ["<button tabindex=2>Save</button>", "Custom focus order"],
  ["<button tabindex=-2>Help</button>", "Skipped by Tab"],
  ['<button aria-hidden="true">A</button>', "Hidden from assistive technology"],
  [
    '<button onkeydown="event.preventDefault();doOtherWork()">A</button>',
    "Review key cancellation",
  ],
  [
    `<button onkeydown="if(event.key===' ')event.preventDefault()">A</button>`,
    "Space activation blocked",
  ],
  [
    `<button onkeydown="if(event.key==='Enter')event.preventDefault()">A</button>`,
    "Enter activation blocked",
  ],
];
for (const [s, t] of flagged)
  assert.ok(
    scan(s).issues.some((r) => r.title === t),
    s,
  );
assert.equal(scan(flagged[9][0]).issues[0].edit, null);
assert.equal(scan('<button\n tabindex="-1">Hi</button>').issues[0].line, 2);
assert.equal(scan("<button>Hi</button>".repeat(3000)).controls, 3000);
console.log(
  "24 independent markup fixtures, handler retention, multiline location and 3,000 controls passed",
);
