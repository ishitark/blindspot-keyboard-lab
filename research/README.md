# Reproducing the TodoMVC keyboard experiment

The [interactive study](https://ishitark.github.io/blindspot-keyboard-lab/study.html) shows keyboard focus in two implementations of the same task list. The [raw results](../docs/todomvc-results.json) include the browser version, rule, repeat count, focus path, computed display value and remaining task count. The observed UI captures are from the first repetition in each condition.

## Run locally

Use Node 22+, Git and Playwright Chromium. From the root of a fresh BlindSpot checkout, run the following. The upstream checkout goes into the ignored artifacts directory. The experiment regenerates the report and screenshots locally.

```sh
npm ci --ignore-scripts
npx playwright install chromium
git clone --filter=blob:none --no-checkout https://github.com/tastejs/todomvc.git artifacts/todomvc
git -C artifacts/todomvc sparse-checkout set examples/javascript-es5/dist examples/jquery/dist
git -C artifacts/todomvc checkout --detach ff43b02e59dfa604386bb382034b2cd07c2bcd8a
node research/todomvc.cjs artifacts/todomvc
```

## Protocol

Each trial uses a fresh Chromium context at 1280 × 800. Playwright serves the upstream distribution files from a local folder at a test origin. All requests outside the allowlisted local files are blocked. There is no connection to a production application. We do not edit upstream files. For the intervention only, Playwright inserts a stylesheet into that fresh page.

1. Reach the task input, type “Book a desk” and press Enter. Check for exactly one row with that title.
2. Test one of three journeys per fresh context. For mouse deletion, hover the task and click its delete button. For keyboard completion, Tab to the task checkbox and press Space. For keyboard deletion, Tab to the task delete button and press Enter if reached. Stop after 20 Tab presses. No direct focus calls or synthetic button clicks are used on the keyboard paths.
3. Verify deletion by checking the row has disappeared. Verify completion by checking both the checked property and completed row class. Record focus, computed visibility and outcome.
4. Run three repetitions for each journey in each of two implementations and two CSS conditions. The first focus entry documents how the new-task input was found. The next is the starting point after creating the task.

The baseline hides Delete until hover. The added rule makes it visible while focus is within the row. This test measures one forward keyboard path. It does not establish that the control has a useful accessible name, is reachable using every navigation method or behaves identically in another browser. The two implementations share CSS. Repetitions measure consistency, not independent users or sites. A second run of the 36 trials produced the same JSON.

Screenshots depict [TodoMVC](https://github.com/tastejs/todomvc) under the [upstream licence](../docs/assets/todomvc-license.md). This is an independent evaluation of a pinned revision.

## Validate the optional model experiment

The recorded [input and result](../docs/model-validation.json) show one prompt to a local Qwen 2.5 Coder 7B instance. The problem and desired focus behavior were specified. Only the baseline ES5 rows and CSS were supplied. The jQuery version was included in validation. The rule agreed with the manual intervention.

To try a new run with Ollama and that model already installed, start from the reproduced baseline above.

```sh
node research/diagnose.mjs artifacts/todomvc
node research/todomvc.cjs artifacts/todomvc --model
```

The diagnosis step accepts a narrow CSS grammar. No arbitrary model-generated script is executed. The validation step saves artifacts/model-validation.json only when all test conditions match the expected outcomes. Model versions and hardware can affect suggestions. Do not overwrite recorded evidence with an unverified result.

To rebuild the linked [Irys evidence](../docs/study-evidence.json) from the included recorded files, run `node research/record.mjs`. This creates a local Blackboard, checks that the recorded outcomes and manual run agree and writes three linked observations. On repeated runs, the local entry identifiers advance. These are evidence references, not user analytics.

## Three-task follow-up

From the same checkout, run these commands in the BlindSpot root.

```sh
npx playwright install firefox
node research/directions.cjs artifacts/todomvc
node research/directions.cjs artifacts/todomvc --firefox
npm run build
node research/record.mjs
```

Each browser runs 12 isolated routes. Two implementations × three styles × two directions. The script seeds First, Middle and Last, parks the pointer away from the rows and focuses either the input or the All filter. It presses Tab or Shift+Tab until the middle Delete receives focus or the opposite boundary is reached, with a 12-key cap. Enter must leave exactly First and Last. The script records immediate focus without moving it after deletion.

Inspect [Chromium](../docs/directions.json) and [Firefox](../docs/firefox.json). The shared visualization builds only when all recorded paths match. If a browser changes behavior, keep the divergent raw results and update the comparison before release. This is one run per combination, separate from the 36 single-task trials.

## Historical label changes

Run `node research/history.cjs` from the checkout with Node.js and curl. The script fetches 12 source snapshots pinned in [pairs.json](pairs.json), parses them as text with the bundled inspector, and checks the ordered line numbers, tags and file sizes against [the recorded output](../docs/historical-results.json). It never executes upstream application code. The [comparison page](https://ishitark.github.io/blindspot-keyboard-lab/install.html#proof) links each file and change.

We searched GitHub for merged pull requests mentioning aria-label and button in the title in HTML-language projects before 2026. Six candidate changes were selected by hand before scanning. One [Canonical contact modal change](https://github.com/canonical/canonical.com/pull/1679) edited JavaScript only, so it provided no markup pair. We kept six relevant files from the remaining five changes, including the two where counts did not fall. The SAP example contains HTML inside Markdown and was passed directly to the parser. The action accepts HTML files only.

For each source file we counted only “Check the accessible name” flags from the full file at the GitHub pull request base and head commits. This includes unchanged lines. We inspected the changed lines to distinguish warnings disappearing at the edit from flags elsewhere. No claim is made about translation values, dynamically built controls, runtime semantics or the present accessibility of a project. This purposive sample cannot establish precision, recall or user preference. The maintainers' edits are independent of BlindSpot.
