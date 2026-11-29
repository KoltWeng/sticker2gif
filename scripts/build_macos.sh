#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

PYTHON_BIN="${PYTHON_BIN:-python3}"

if [[ "${SKIP_PIP:-0}" != "1" ]]; then
  "$PYTHON_BIN" -m pip install -r requirements-build.txt
fi

mkdir -p vendor/ms-playwright
if ! find vendor/ms-playwright -maxdepth 4 -name "chrome-headless-shell" -type f | grep -q .; then
  PLAYWRIGHT_BROWSERS_PATH="$PWD/vendor/ms-playwright" "$PYTHON_BIN" -m playwright install chromium --only-shell
fi

if [[ ! -s vendor/lottie.min.js ]]; then
  curl -fsSL "https://cdnjs.cloudflare.com/ajax/libs/bodymovin/5.12.2/lottie.min.js" -o vendor/lottie.min.js
fi

"$PYTHON_BIN" -m PyInstaller --clean --noconfirm sticker2gif.spec

mkdir -p release
rm -f release/Sticker2GIF-macOS.zip release/Sticker2GIF-macOS.dmg

# 1) Create macOS .dmg drag-to-Applications installer
DMG_STAGE="$(mktemp -d)"
trap 'rm -rf "$DMG_STAGE"' EXIT
cp -R "dist/Sticker2GIF.app" "$DMG_STAGE/Sticker2GIF.app"
ln -s /Applications "$DMG_STAGE/Applications"

hdiutil create \
  -volname "Sticker2GIF" \
  -srcfolder "$DMG_STAGE" \
  -ov \
  -format UDZO \
  "release/Sticker2GIF-macOS.dmg"

# 2) Also archive standalone .app zip
ditto -c -k --sequesterRsrc --keepParent "dist/Sticker2GIF.app" "release/Sticker2GIF-macOS.zip"

echo "Built release/Sticker2GIF-macOS.dmg"
echo "Built release/Sticker2GIF-macOS.zip"
