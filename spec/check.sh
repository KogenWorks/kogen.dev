#!/bin/sh
set -eu
root=$(cd "$(dirname "$0")/.." && pwd)
node_bin=$(node -p 'process.execPath')
python_bin=$(python3 -c 'import sys; print(sys.executable)')
work=$(mktemp -d "${TMPDIR:-/tmp}/kogen-spec.XXXXXX")
trap 'rm -rf "$work"' EXIT INT TERM
mkdir "$work/home" "$work/tmp"
cd "$root"
env -i PATH="$PATH" HOME="$work/home" TMPDIR="$work/tmp" XDG_CACHE_HOME="$work/tmp" XDG_CONFIG_HOME="$work/tmp" ASTRO_TELEMETRY_DISABLED=1 PYTHONDONTWRITEBYTECODE=1 SPEC_WORK="$work" SPEC_PYTHON="$python_bin" "$node_bin" --test --test-reporter=spec spec/spec.test.mjs
