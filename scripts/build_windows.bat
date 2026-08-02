@echo off
setlocal

cd /d "%~dp0\.."

python -m pip install -r requirements-build.txt
if not exist vendor\ms-playwright mkdir vendor\ms-playwright
set PLAYWRIGHT_BROWSERS_PATH=%CD%\vendor\ms-playwright
python -m playwright install chromium --only-shell

powershell -NoProfile -ExecutionPolicy Bypass -Command "Invoke-WebRequest -Uri https://cdnjs.cloudflare.com/ajax/libs/bodymovin/5.12.2/lottie.min.js -OutFile vendor\lottie.min.js"

python -m PyInstaller --clean --noconfirm sticker2gif.spec

if not exist release mkdir release
powershell -NoProfile -ExecutionPolicy Bypass -Command "Compress-Archive -Path dist\\Sticker2GIF.exe -DestinationPath release\\Sticker2GIF-Windows.zip -Force"

echo Built release\Sticker2GIF-Windows.zip
