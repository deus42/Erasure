#!/usr/bin/env bash
# Launch the native Metal 3D build of REDACTED (Godot 4.7+, Forward+).
# Usage: scripts/play-godot.sh [--fullscreen | --windowed | --check | --help]
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
PROJECT_DIR="$REPO_ROOT/godot-app"
PROJECT_FILE="$PROJECT_DIR/project.godot"
MIN_MAJOR=4
MIN_MINOR=7

usage() {
	cat <<'EOF'
REDACTED: native Metal 3D playtest

Usage: scripts/play-godot.sh [mode]

  (no flag)      maximized window (default)
  --fullscreen   fullscreen
  --windowed     1920x1080 window
  --check        check Godot, the project and the main scene, then exit (no window)
  -h, --help     show this help

Godot is found at /Applications/Godot.app, otherwise on PATH.
Set GODOT_BIN=/path/to/Godot to pick another binary.
EOF
}

controls() {
	cat <<'EOF'
 ┌─ Керування · Controls ───────────────────────────────────────┐
 │ Клік · Click            іти · walk                           │
 │ 2× клік · Double-click  бігти · jog                          │
 │ WASD (+ Shift)          іти (бігти) · walk (jog)             │
 │ F                       взаємодія · interact                 │
 │ Tab                     підсвітити · highlight               │
 │ 1                       парасолька · umbrella                │
 │ J                       телефон · phone                      │
 │ Esc                     пауза, UK/EN · pause, UK/EN          │
 │ M                       звук · mute                          │
 │ Q / E · Wheel · Home    камера · turn, zoom, reset           │
 └──────────────────────────────────────────────────────────────┘
EOF
}

die() {
	printf 'play-godot: %s\n' "$1" >&2
	exit 1
}

find_godot() {
	if [[ -n "${GODOT_BIN:-}" ]]; then
		[[ -x "$GODOT_BIN" ]] || die "GODOT_BIN is set but not executable: $GODOT_BIN"
		printf '%s\n' "$GODOT_BIN"
		return
	fi
	local app="/Applications/Godot.app/Contents/MacOS/Godot"
	if [[ -x "$app" ]]; then
		printf '%s\n' "$app"
		return
	fi
	if command -v godot >/dev/null 2>&1; then
		command -v godot
		return
	fi
	die "Godot 4.7+ not found. Install Godot.app in /Applications, put 'godot' on PATH, or set GODOT_BIN."
}

# Prints the version string; fails if it is older than MIN_MAJOR.MIN_MINOR.
check_version() {
	local godot="$1" version major minor
	version="$("$godot" --headless --audio-driver Dummy --version 2>/dev/null | tail -n 1)"
	[[ "$version" =~ ^([0-9]+)\.([0-9]+) ]] || die "could not read the Godot version from: $godot"
	major="${BASH_REMATCH[1]}"
	minor="${BASH_REMATCH[2]}"
	if ((major < MIN_MAJOR || (major == MIN_MAJOR && minor < MIN_MINOR))); then
		die "Godot $version is too old; need $MIN_MAJOR.$MIN_MINOR or newer."
	fi
	printf '%s\n' "$version"
}

# Prints the main scene path; fails if it is unset or missing on disk.
check_main_scene() {
	local scene
	scene="$(sed -n 's/^run\/main_scene="\(.*\)"$/\1/p' "$PROJECT_FILE" | head -n 1)"
	[[ -n "$scene" ]] || die "run/main_scene is not set in $PROJECT_FILE"
	if [[ "$scene" == res://* ]]; then
		[[ -f "$PROJECT_DIR/${scene#res://}" ]] || die "main scene is missing: $scene"
	fi
	printf '%s\n' "$scene"
}

mode="maximized"
case "${1:-}" in
	"") ;;
	--fullscreen) mode="fullscreen" ;;
	--windowed) mode="windowed" ;;
	--check) mode="check" ;;
	-h | --help)
		usage
		echo
		controls
		exit 0
		;;
	*)
		usage >&2
		die "unknown option: $1"
		;;
esac
(($# <= 1)) || die "pass one option at most"

[[ -f "$PROJECT_FILE" ]] || die "project not found: $PROJECT_FILE"
GODOT="$(find_godot)"
VERSION="$(check_version "$GODOT")"
SCENE="$(check_main_scene)"

printf 'REDACTED · Godot %s · Metal · %s\n' "$VERSION" "$mode"
printf '  godot:   %s\n  project: %s\n  scene:   %s\n\n' "$GODOT" "$PROJECT_DIR" "$SCENE"
controls

case "$mode" in
	check)
		echo
		echo "OK: ready to play. Run without --check to start."
		exit 0
		;;
	fullscreen) window_args=(--fullscreen) ;;
	windowed) window_args=(--resolution 1920x1080) ;;
	*) window_args=(--maximized) ;;
esac

exec "$GODOT" --path "$PROJECT_DIR" "${window_args[@]}"
