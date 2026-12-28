#!/bin/zsh
# Copy and sign ONLY a fresh QA clone. The installed app and saves stay intact.
set -eu
parent=${1:-output}
mkdir -p .tmp
run=${2:-"$(mktemp -d .tmp/native-activities.XXXXXX)"}
test ! -e "$run/Game.app" && test ! -L "$run/Game.app" || exit 2
test ! -e "$run/packs" && test ! -L "$run/packs" || exit 2
test ! -e "$run/test-session" && test ! -L "$run/test-session" || exit 2
sourceFile="${DIAGNOSTIC:-tests/native-activities.mjs}"
test -r "$sourceFile"
if [[ -n "${FRAME_PROFILE:-}" ]]; then
  case "${sourceFile:t}-$FRAME_PROFILE" in
    native-frame-budget.mjs-[012]-(standard|hd)-(30|60)) ;;
    native-retina.mjs-2-(standard|hd)-60) ;;
    *) echo "FRAME_PROFILE supports native-frame-budget (e.g. 1-hd-30) and native-retina (2-hd-60)" >&2; exit 2 ;;
  esac
fi
mkdir -p "$run/test-session"
cp -cRp "$parent/九龙湖来信.app" "$run/Game.app"
if [ -d "$parent/packs/pbr" ];then cp -cRp "$parent/packs" "$run/packs";fi
targetFile="$run/Game.app/Contents/Resources/diagnostics.js"
if [[ -n "${FRAME_PROFILE:-}" ]]; then
  printf 'window.frameBudgetProfile="%s";\n' "$FRAME_PROFILE" > "$targetFile"
  cat "$sourceFile" >> "$targetFile"
else
  cp "$sourceFile" "$targetFile"
fi
codesign --force --sign - --timestamp=none "$run/Game.app"
codesign --verify --strict --deep "$run/Game.app"
# Six 10-second samples plus game startup and scene changes can exceed
# the 90-second smoke-test budget. Use the app's full benchmark mode.
mode=--textures
report="$run/test-session/textures.json"
case "${sourceFile:t}" in
  native-gala-performance.mjs|native-arena-performance.mjs)
    mode=--bench
    report="$run/test-session/benchmark.json"
    ;;
esac
rc=0
"$run/Game.app/Contents/MacOS/Campus" "$mode" >"$run/session.log" 2>&1 || rc=$?
tail -n 5 "$run/session.log"
test -s "$report"
cat "$report";echo
node -e 'const r=JSON.parse(require("node:fs").readFileSync(process.argv[1],"utf8"));
  if (r.error || !r.drawn) {console.error(r.error || "No rendered frames");process.exit(2)}' "$report"
exit $rc
