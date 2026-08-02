@echo off
setlocal

cd /d "%~dp0\.."

python -m pip install -r requirements-build.txt
if not exist vendor\ms-playwright mkdir vendor\ms-playwright
set PLAYWRIGHT_BROWSERS_PATH=%CD%\vendor\ms-playwright
python -m playwright install chromium
powershell -NoProfile -ExecutionPolicy Bypass -Command "Remove-Item vendor\ms-playwright\chromium-[0-9]*, vendor\ms-playwright\ffmpeg-[0-9]* -Recurse -Force -ErrorAction SilentlyContinue"

powershell -NoProfile -ExecutionPolicy Bypass -Command "Invoke-WebRequest -Uri https://cdnjs.cloudflare.com/ajax/libs/bodymovin/5.12.2/lottie.min.js -OutFile vendor\lottie.min.js"

if not exist vendor mkdir vendor
if not exist vendor\ffmpeg.exe (
  powershell -NoProfile -ExecutionPolicy Bypass -Command "Invoke-WebRequest -Uri https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip -OutFile vendor\\ffmpeg.zip; Expand-Archive vendor\\ffmpeg.zip -DestinationPath vendor\\ffmpeg_tmp -Force; $ffmpeg = Get-ChildItem vendor\\ffmpeg_tmp -Recurse -Filter ffmpeg.exe | Select-Object -First 1; Copy-Item $ffmpeg.FullName vendor\\ffmpeg.exe -Force"
)

python -m PyInstaller --clean --noconfirm sticker2gif.spec

if not exist release mkdir release
powershell -NoProfile -ExecutionPolicy Bypass -Command "Compress-Archive -Path dist\\Sticker2GIF.exe -DestinationPath release\\Sticker2GIF-Windows.zip -Force"

echo Built release\Sticker2GIF-Windows.zip
