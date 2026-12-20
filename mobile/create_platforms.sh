#!/bin/sh
set -eu

SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
cd "$SCRIPT_DIR"
flutter create --platforms=android,ios --project-name=paier_mobile --org=com.darkanims6 --no-pub .
