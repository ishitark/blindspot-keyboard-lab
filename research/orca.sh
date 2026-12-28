#!/usr/bin/env bash
# Run from the repository root. Private desktop and accessibility bus only.
set -eu
if [[ "${1:-}" != "--isolated" ]]; then
  export PLAYWRIGHT_BROWSERS_PATH="${PLAYWRIGHT_BROWSERS_PATH:-$HOME/.cache/ms-playwright}"
  exec xvfb-run -a dbus-run-session -- bash research/orca.sh --isolated
fi
test_home=$(mktemp -d)
export HOME="$test_home"
export GSETTINGS_BACKEND=memory XDG_CONFIG_HOME="$HOME/.config" XDG_RUNTIME_DIR="$HOME/run"
mkdir -p "$XDG_CONFIG_HOME/speech-dispatcher" "$XDG_RUNTIME_DIR"
chmod 700 "$XDG_RUNTIME_DIR"
export GTK_MODULES=gail:atk-bridge NO_AT_BRIDGE=0
unset SESSION_MANAGER
printf 'AudioOutputMethod "alsa"\nAudioALSADevice "null"\nAddModule "espeak-ng" "sd_espeak-ng" ""\nDefaultModule espeak-ng\n' > "$HOME/.config/speech-dispatcher/speechd.conf"
speech-dispatcher -s -t 35 -C "$HOME/.config/speech-dispatcher" >"$HOME/speech.log" 2>&1 &
speech=$!
sleep 1
orca -u "$HOME/orca" --debug-file "$HOME/log" >"$HOME/stdout" 2>&1 &
reader=$!
trap 'kill "$reader" "$speech" 2>/dev/null || true; rm -rf -- "$test_home"' EXIT
sleep 4
node research/orca.cjs
python3 - "$HOME/log" <<'PY'
import sys
lines=[s.split("SPEECH OUTPUT: '",1)[1].split("'",1)[0] for s in open(sys.argv[1],errors="replace") if "SPEECH OUTPUT: '" in s]
expected=["Delete Send the agenda push button.","Send the agenda check box not checked.","Delete Book a desk push button.","Send the agenda check box not checked.","Book a desk deleted. Both other tasks remain."]
cursor=0
for item in expected:
    cursor=lines.index(item,cursor)+1
    print(item)
PY
