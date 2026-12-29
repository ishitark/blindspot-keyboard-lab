# BlindSpot · Can you reach Delete?

An AI-generated CSS change passed six forward keyboard trials. Shift+Tab still skipped the button. BlindSpot lets you reproduce the failure, compare repairs and check which task receives focus after deletion.

**[Play the keyboard challenge](https://ishitark.github.io/blindspot-keyboard-lab/)** · [Compare the real browser runs](https://ishitark.github.io/blindspot-keyboard-lab/study.html#reverse) · [Inspect HTML locally](https://ishitark.github.io/blindspot-keyboard-lab/workspace.html) · [Read the Orca transcript](research/orca.md)

Choose **Start here** and press Shift+Tab twice. Switch to **Full repair**, choose **Start here** again, press Shift+Tab three times and hit Enter. Without a keyboard, select **Replay reverse path**.

[![BlindSpot keyboard challenge showing the AI patch skipping the middle Delete button](docs/assets/challenge.png)](https://ishitark.github.io/blindspot-keyboard-lab/)

[Repair studio](https://ishitark.github.io/blindspot-keyboard-lab/studio.html) · [Keyboard lab](https://ishitark.github.io/blindspot-keyboard-lab/replay.html) · [Benchmark evidence](evidence.json)

## Pick a starting point

| What you need | Start here | What you get |
| --- | --- | --- |
| Check static HTML on pull requests | [Configure GitHub Actions](https://ishitark.github.io/blindspot-keyboard-lab/install.html) | Line annotations without running page scripts |
| Check a change before merging | [Build a Playwright check](https://ishitark.github.io/blindspot-keyboard-lab/builder.html) | A local Node.js module for your own selectors |
| Compare two interactions without seeing the labels first | [Try both lists](https://ishitark.github.io/blindspot-keyboard-lab/compare.html) | A private, discardable report that includes incomplete attempts |
| Review a static page | [Inspect HTML](https://ishitark.github.io/blindspot-keyboard-lab/workspace.html) | A reviewable edit and a copy you can retest |

### Add a review to GitHub Actions

[Download the starter workflow](docs/blindspot.yml) or [choose a file in the installer](https://ishitark.github.io/blindspot-keyboard-lab/install.html). Save it under `.github/workflows/blindspot.yml` and set `file` to an existing UTF-8 HTML file in your checkout. The pinned action uses Node on the Ubuntu runner. It requires no npm install, API key or browser. Normal runner limits apply.

For a local preview in this repository, run `node scan.cjs examples/broken.html`. Add `--strict` to return exit code 1 on findings. Bad input returns 2. The action defaults to warnings, annotates the first 20 and exposes the total as `findings`. It reads one regular file up to 500,000 bytes and skips execution of scripts. Use the Playwright builder for runtime behavior.

[Review six historical files](https://ishitark.github.io/blindspot-keyboard-lab/install.html#proof). In five selected merged changes, eight accessible-name warnings disappeared across four files. Two files showed no change. These are retrospective checks of real code, not installs by those projects.

### Run your first check

In a project with Playwright and Chromium installed, download the example from the builder and run these commands in its directory.

```sh
node focus-check.cjs
node focus-check.cjs --broken
```

The second command should exit with an error. Then enter your own selectors in the builder, download the custom module and import it into an existing test after preparing the page. The check moves focus without activating the target. Keep sensitive selectors local.

```js
const checkFocus = require("./focus-check.cjs");
// Inside your existing Playwright test, after rendering the component
await checkFocus(page);
```

[Report a setup blocker or a real project run](https://github.com/ishitark/blindspot-keyboard-lab/issues/new?template=test-builder.yml). The form is public. No submission is required to use the tool.

## Use it in a frontend pull request

For frontend maintainers reviewing a change to row actions, a click test can miss keyboard regressions. Run the [standalone check](docs/reverse-delete.cjs) in this checkout with Playwright Chromium installed. It defaults to the public sandbox and uses disposable tasks.

```sh
node docs/reverse-delete.cjs --ai   # expected failure before Enter
node docs/reverse-delete.cjs        # full repair passes
```

Import `checkReverseDelete` into your own test, pass locators for a seeded list and adjust the expected task names and number of key presses. Use a test environment with disposable data. The check presses Enter once the intended button has focus. The inspector's CSS edits alone do not implement focus recovery.

## Evaluating adoption

The comparison varies the presentation order, withholds repair labels until preference is recorded and reports activation method separately from use of Shift+Tab. The visible controls differ, so this is not a blinded trial. It cannot prove which direction was used for every step. No results are uploaded automatically. A visitor can discard the report, copy it or open a GitHub draft.

Keep comparison feedback, self-reported project use and independently inspectable project adoption separate. A public change incorporating a custom check can substantiate adoption. A download, clone, automated test, preference or author run cannot. Count repeat reports by the same person once per outcome and retain incomplete attempts. Volunteers who publish feedback are self-selected.

## Evidence and limits

An earlier [WordPress Gutenberg report](https://github.com/WordPress/gutenberg/issues/24862) describes a hover-only control and unexpected keyboard order. The [TodoMVC specification](https://github.com/tastejs/todomvc/blob/master/app-spec.md) describes revealing removal on hover. These sources help explain the problem. Neither is feedback on BlindSpot.

The [session panel](https://ishitark.github.io/blindspot-keyboard-lab/#session) summarizes the latest reverse attempt for each repair in memory. It checks the starting point, focus transitions, activation and resulting state. Preview and pointer clicks alone cannot complete a keyboard route. Reloading or clearing the session removes the report. Sharing through GitHub is optional and public. Browser automation can also produce these reports. Count only independently confirmed participants, keep author tests separate, and record incomplete attempts and negative feedback. No independent participant results are claimed in this release.

## One real failure, from reproduction to retest

We ran unmodified TodoMVC builds for JavaScript ES5 and jQuery. Mouse deletion passed 6/6 trials. Keyboard deletion passed 0/6. Showing Delete when its row contains focus raised keyboard deletion to 6/6, while mouse deletion and checkbox completion stayed at 6/6. These two builds share CSS. This is one reproducible pattern, not an estimate of how often developers make this mistake.

[Step through the focus captures](https://ishitark.github.io/blindspot-keyboard-lab/study.html) · [Try the hover example](https://ishitark.github.io/blindspot-keyboard-lab/index.html#hover) · [Reproduce the 36-trial experiment](research/README.md)

### The first repair still skipped Delete

[Compare Tab and Shift+Tab](https://ishitark.github.io/blindspot-keyboard-lab/study.html#reverse). In a three-task list, the focus rule let us delete the middle task going forward. Approaching from the filters in reverse skipped Delete in both implementations. Keeping the action visible worked both ways. Focus then landed on the page body in ES5 or the new-task input in jQuery. The inspector lets you preview and export either approach for supported inline styles.

Irys Workbench reviewed the public single-task results and recommended multi-task, reverse, post-delete and cross-browser checks. We had already started the first three. We then ran Firefox. All 12 routes matched Chromium. The [Blackboard evidence](docs/study-evidence.json) links this counterexample to the initial retest. These measurements do not establish screen reader compatibility or accessibility conformance.

### How Irys is used

BlindSpot uses [Irys Stateful Swarms](https://github.com/dl1683/irys-stateful-swarms) through its local Blackboard package. The [study recorder](research/record.mjs) links source observations, a local Qwen recommendation and verified outcomes and the reverse-navigation counterexample as four linked entries. Inspect the [Irys evidence links](docs/study-evidence.json) and [model prompt and Chromium results](docs/model-validation.json). The [history module](memory.mjs) compares repeated project audits, and the [lab recorder](publish-local.mjs) preserves each interaction experiment. The optional model runs separately in Ollama. No hosted account, paid API or inference server is required to reproduce the browser checks.

## Try the challenge

Select **AI patch**, activate **Start here** and move the pointer away from the list. Press Shift+Tab twice. The middle checkbox receives focus after its Delete button has already been skipped. Select **Full repair**, activate **Start here** again and press Shift+Tab three times, then Enter. Focus moves to the next remaining checkbox. The guided replay illustrates the path without requiring a keyboard. Only live focus events measure your own interaction.

The [Orca test](research/orca.md) checks generated screen reader announcements in Firefox. Run `node challenge-test.cjs` for Chromium or add `--firefox` for Firefox. [Share a keyboard case](https://github.com/ishitark/blindspot-keyboard-lab/issues/new?template=keyboard-case.yml) with a public minimal reproduction.

## Try the [flight workspace](https://ishitark.github.io/blindspot-keyboard-lab/workspace.html)

1. Click **Check in**, then press Enter while the button has focus.
2. Select **Apply fix & retest** and press Enter again. The workspace will confirm a paired result only if you first observed the blocked key.
3. Choose **Inspect my HTML** and load the example or your own file. Review each source change, rescan and export a copy.

The browser inspector parses up to 500 KB of UTF-8 HTML with parse5. It does not render the file or execute its scripts. Static flags are heuristics, not a live test. Your downloaded HTML retains the source scripts, so open only trusted files. The JSON export omits source text. Run `npm run build` to rebuild the scanner and replay page, and `node workspace-test.cjs` to check the upload and demo flows.

The workspace estimates native tab order, highlights source lines and offers undoable edits, including author-supplied alternative text. It can flag a narrow class of top-level inline CSS rules with display:none and a corresponding hover-only display change. It offers a focus-within edit only in supported patterns with a prior focusable control. The browser inspector cannot compute all CSS, radio groups, external scripts, hidden state or managed navigation. Always retest the result. The example has a Playwright test that runs before and after the edit.

## Check your own buttons

Use Node 22+ and a trusted, self-contained local HTML file.

```sh
npm ci --ignore-scripts
npx playwright install chromium
npm run check -- examples/fixed.html
npm run check -- examples/broken.html
```

The broken example intentionally returns 1. Replace its path with your own file. The checker compares mouse, Enter and Space click events for visible enabled native buttons. It uses up to 100 Tab presses per target. Exit 0 means matching activation, 1 means review, and 2 means an input or execution error. Network requests are blocked. This tool executes page scripts, so only run it on your own trusted test fixtures. It cannot confirm downstream business outcomes or handle multi-page flows.

## Verify a repair without changing the input

The [live studio](https://ishitark.github.io/blindspot-keyboard-lab/studio.html) demonstrates three editable keyboard failures. Paste a single plain-text button into the studio to reproduce supported Enter, Space or Tab blockers on a safe replica. The page does not run your scripts. A confirmation appears only after the same action fails on the original and succeeds on the edited replica. Run the local tool for browser verification on your own trusted fixture.

```sh
npm run repair -- examples/broken.html artifacts/trial
# Expect this first test to fail on Save draft.
node artifacts/trial/regression.cjs examples/broken.html
# Then run the same test against the proposed copy.
node artifacts/trial/regression.cjs artifacts/trial/candidate.html
```

Use a fresh output folder under the repository each time. The runner probes up to 30 native buttons and 60 Tab stops per target. It checks for one click per activation on every visible enabled button. It considers only a negative tabindex of -1 or a simple inline key cancellation. Multi-statement handlers and recognized managed-focus widgets are left for review. A tab in a tablist may intentionally require arrow keys instead of another Tab press. It saves a candidate only when every retested control passes and labels and indices match. Exit 1 means review and 2 means execution error. Inspect report.json and the diff before adopting a change. Intentional focus management, dynamic pages, form results, downstream effects and assistive technology behavior require human review.

**Optional local model.** With Ollama running locally and qwen2.5-coder:7b already installed, use `npm run repair -- examples/broken.html artifacts/model --ai`. Only action outcomes and eligible attribute names go to the loopback model. It may select a change or decline. No model-generated code is executed. [See the recorded local model result](docs/ai-evidence.json). No credentials or inference service are needed in default mode.

**Irys repair history.** Set BLINDSPOT_PROJECT to a short project name before successive runs on the same fixture. Blackboard compares fingerprinted IDs or unique names across runs in .blackboard. Ambiguous matches are marked uncertain. Existing position-only history starts a new baseline. Resolved means the new input passed, not just that a candidate exists. [See the three-run example](docs/history.json). Keep generated reports private when working on nonpublic pages.

Run `npm run test:repair` and `node studio-test.cjs` for regression coverage.

## Reproduce the experiment

Run `npm run lab && npm run smoke`. Use `node site.cjs` to refresh the static pages after regenerating both reports. CI also runs the five-suite experiment below.

| Source | Planted faults | Flagged by axe | Distinguished by targeted assertions |
|---|---:|---:|---:|
| Synthetic interactions | 10 | 1 | 10 |
| GitHub web components in a local harness | 2 | 0 | 2 |

The second group uses [GitHub Tab Container](https://github.com/github/tab-container-element) 4.9.0 and [GitHub Details Dialog](https://github.com/github/details-dialog-element) 3.1.4. The host page intercepts ArrowRight or Escape. The unmodified components passed. These are **deliberate integration faults**, not bug reports against GitHub. See [the component harness](components.cjs).

Each targeted test has a hand-specified outcome. The examples were chosen to exercise interaction behavior, so the comparison is not an estimate of real-world detection rates. Run automated scans alongside interaction and assistive-technology testing.

## Explore the replay

Open BlindSpot.html offline. Select Dismiss a dialog, then Replay. Watch Escape close only the original. Switch to Announce expansion to see identical-looking panels report different states. Download the evidence or copy a check into a Playwright script with Node strict assert and its matching fixture loaded.

After the installation steps below, run npm run lab and node smoke.cjs. Run the lab again to compare runs. Project code is licensed under Apache-2.0. Dependencies retain their own licenses.

The ten hand-authored scenarios in journeys.cjs each have one fault, a key sequence and an expected outcome. lab.cjs captures Chromium frames after each key, scans with axe before and after, then reloads and verifies the generated assertion separately. A run stops if the assertion fails on the control or passes on its mutation. evidence.json contains measured outcomes and scan rule IDs. The HTML embeds recorded frames. Test generation and repair tips are deterministic.

Axe flagged the unnamed button. Nine interaction or state changes produced no axe violations at either checkpoint. All ten targeted checks distinguished their paired fixtures. These selected cases favor interaction tests. They cannot establish prevalence or WCAG compliance. No screen reader or human usability tests were conducted. The name metric counts matches and focus uses focused text.

## Local memory

publish-local.mjs uses the Irys Stateful Swarms Blackboard package (@iqidis/blackboard-mcp 0.2.4) through its store and logic modules. Each run stores a document and one observation per case linked to predecessors by title. The report compares scan IDs and outcomes, not pixels. State lives under .blackboard/blindspot-lab in the current folder or CLAUDE_PROJECT_DIR when set. Keep it private. The HTML carries a snapshot of local run history. Fresh installations start their own history. No hosted API is needed.

## Original test-suite audit

Would your tests notice if a keyboard user could no longer start an application?

Open report.html directly in a browser. Select the first Enter cell. Tab to Original and press Enter, then repeat on Broken. Try clicking Broken. Inspect the generated check. Select the final row to see the stronger suite.

## Run locally

Use Node 22 or later with npm. From this folder run

    npm ci
    npx playwright install chromium
    npm test
    npm run verify

Alternatively set CHROME to a compatible Chromium executable. Initial dependency downloads require internet access. The benchmark requires no account, API key, model or hosted service. Use a regular non-root account.

## What the numbers mean

One synthetic grant form, five cumulative test suites, five changes per suite. These are 25 comparisons on a single fixture. Each row includes a mouse click and an axe-core scan before activation. Subsequent rows add sequential focus, Enter activation, Space activation and a status role check, in that order. A defect is missed if all existing checks pass. Compare rows to see the marginal effect of each added check. The result is scoped to these five changes. No general accessibility score is implied.

The runner first requires a passing clean baseline. Each mutation runs on a fresh document. It suppresses Enter or Space, removes the button from tab order, clears its name or strips status semantics. Each generated assertion must pass on the clean fixture and fail on the corresponding variant. Infrastructure exceptions stop the audit. results.json contains per-run evidence. verify.cjs replays the generated checks on clean fixtures. The interactive buttons in the report illustrate the selected keyboard failure.

## Try your own fixture

Copy cases.cjs to local.cjs and edit the exported array. Run node audit.cjs local.cjs from this folder. This replaces the report, raw results and generated checks. Back them up first. Give each case a suite label, inline html, exact button name, selector, status selector and expected result text. An optional async test(page) must return true on success or false on a detected failure. Use trusted code only. The module runs as local Node code. Browser network requests are blocked during fixture runs.

This prototype expects a native text button as the first tab stop, synchronous action and a dedicated status element. It does not import arbitrary repositories, test screen readers, certify WCAG compliance or automatically fix a site. Generated checks use deterministic templates. The original five-suite test is deterministic and separate from the Irys-backed studies. Review generated code before reuse.

The report is self-contained. For private projects inspect all generated files before sharing because they can contain fixture source and test data.
