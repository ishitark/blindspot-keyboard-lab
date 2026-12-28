# What Orca announced

This check covers the full repair in the [live challenge](https://ishitark.github.io/blindspot-keyboard-lab/). The original TodoMVC builds were tested separately for focus order.

Playwright drove headed Firefox 162.0.1 on Linux in an isolated Xvfb session with Orca 42.0. We selected Full repair, activated Start here, pressed Shift+Tab three times and pressed Enter. These five lines are extracted from the Orca speech output log in order.

1. Delete Send the agenda push button.
2. Send the agenda check box not checked.
3. Delete Book a desk push button.
4. Send the agenda check box not checked.
5. Book a desk deleted. Both other tasks remain.

The check verifies that Orca generated the control names, state and deletion status. Speech Dispatcher used eSpeak NG with an ALSA null sink. No person rated audio quality, timing or usability. Other versions, languages and screen readers can announce controls differently.

## Reproduce

Use a Linux test environment with Xvfb, xauth, D-Bus, Orca, Speech Dispatcher, eSpeak NG, Python 3 and English speech settings. From the repository root run the following commands.

```sh
npm ci --ignore-scripts
npx playwright install firefox
bash research/orca.sh
```

The script uses an isolated desktop and temporary profile. It fails if the five English utterances are absent or out of order. Diagnostic logs may contain local file paths. Only the expected phrases are printed from the speech log.
