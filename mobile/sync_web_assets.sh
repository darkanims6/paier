#!/bin/sh
set -eu

ROOT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
mkdir -p "$ROOT_DIR/mobile/assets/web"
cp -R "$ROOT_DIR/web/." "$ROOT_DIR/mobile/assets/web/"
printf 'Copied web app assets into mobile/assets/web.\n'
