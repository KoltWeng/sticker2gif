#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

python3 -m pip install -r requirements-build.txt
mkdir -p vendor/ms-playwright
PLAYWRIGHT_BROWSERS_PATH="$PWD/vendor/ms-playwright" python3 -m playwright install chromium --only-shell
curl -L "https://cdnjs.cloudflare.com/ajax/libs/bodymovin/5.12.2/lottie.min.js" -o vendor/lottie.min.js
python3 -m PyInstaller --clean --noconfirm sticker2gif.spec

mkdir -p release
ditto -c -k --sequesterRsrc --keepParent "dist/Sticker2GIF.app" "release/Sticker2GIF-macOS.zip"

echo "Built release/Sticker2GIF-macOS.zip"
