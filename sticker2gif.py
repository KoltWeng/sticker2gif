import gzip
import io
import json
import os
import re
import shutil
import subprocess
import sys
import time
import warnings

import requests

warnings.filterwarnings("ignore")

from runtime_paths import chromium_executable_path, ensure_output_root, ffmpeg_cmd, lottie_script_path, playwright_browsers_path, prune_empty_dir

BOT_TOKEN_ENV = "TELEGRAM_BOT_TOKEN"

# Telegram Bot Token 形如 123456789:AA... ，异常信息里常带完整请求 URL
_TOKEN_PATTERN = re.compile(r"\d{6,12}:[A-Za-z0-9_-]{20,}")


def redact(text):
    """抹掉文本里的 Bot Token，避免日志或截图泄露凭据。"""
    text = str(text)
    token = os.environ.get(BOT_TOKEN_ENV, "").strip()
    if token:
        text = text.replace(token, "***")
    return _TOKEN_PATTERN.sub("***", text)


def get_bot_token():
    token = os.environ.get(BOT_TOKEN_ENV, "").strip()
    if not token:
        raise RuntimeError(f"请先设置 {BOT_TOKEN_ENV}，或在 GUI 高级设置中填写 Telegram Bot Token")
    return token


def api_base():
    return f"https://api.telegram.org/bot{get_bot_token()}"

def get_proxies():
    port = os.environ.get("PROXY_PORT", "")
    if port:
        return {"http": f"http://127.0.0.1:{port}", "https": f"http://127.0.0.1:{port}"}
    http = os.environ.get("http_proxy", "")
    if http:
        return {"http": http, "https": http}
    return {}


DOWNLOAD_RETRIES = 8


def download_file(file_id, save_dir):
    for attempt in range(DOWNLOAD_RETRIES):
        try:
            token = get_bot_token()
            base = f"https://api.telegram.org/bot{token}"
            r = requests.get(f"{base}/getFile", params={"file_id": file_id}, timeout=15, verify=False, proxies=get_proxies()).json()
            file_path = r["result"]["file_path"]
            data = requests.get(
                f"https://api.telegram.org/file/bot{token}/{file_path}",
                timeout=30, verify=False, proxies=get_proxies()
            ).content
            local = os.path.join(save_dir, os.path.basename(file_path))
            with open(local, "wb") as f:
                f.write(data)
            return local
        except Exception as e:
            if attempt < DOWNLOAD_RETRIES - 1:
                print(f"重试({attempt+1}/{DOWNLOAD_RETRIES - 1})...", end=" ", flush=True)
                time.sleep(2)
            else:
                raise RuntimeError(redact(e)) from None


def webm_to_gif(webm_path, gif_path):
    from PIL import Image

    frames_dir = webm_path + "_frames"
    os.makedirs(frames_dir, exist_ok=True)
    palette = gif_path.replace(".gif", "_palette.png")

    try:
        # 拆帧时保留 Alpha 通道，输出 RGBA PNG
        subprocess.run([
            ffmpeg_cmd(), "-y", "-i", webm_path,
            "-vf", "format=rgba",
            os.path.join(frames_dir, "frame%04d.png")
        ], capture_output=True)

        # 读取所有帧
        frame_files = sorted([
            f for f in os.listdir(frames_dir) if f.endswith(".png")
        ])

        if not frame_files:
            return

        # 用 ffmpeg palette 两遍法合成 GIF，保留透明
        frames_pattern = os.path.join(frames_dir, "frame%04d.png")

        subprocess.run([
            ffmpeg_cmd(), "-y", "-i", frames_pattern,
            "-vf", "palettegen=max_colors=256:reserve_transparent=1:stats_mode=diff",
            palette
        ], capture_output=True)

        subprocess.run([
            ffmpeg_cmd(), "-y", "-i", frames_pattern, "-i", palette,
            "-lavfi", "[0:v][1:v] paletteuse=dither=none:new=1:alpha_threshold=128",
            "-loop", "0", gif_path
        ], capture_output=True)
    finally:
        if os.path.exists(palette):
            os.remove(palette)
        shutil.rmtree(frames_dir, ignore_errors=True)


def tgs_to_gif(tgs_path, gif_path):
    from PIL import Image
    from playwright.sync_api import sync_playwright

    with gzip.open(tgs_path, "rb") as f:
        lottie_data = f.read().decode("utf-8")

    meta = json.loads(lottie_data)
    fps = float(meta.get("fr", 30))
    target_fps = min(fps, 30)
    frame_step = max(1, round(fps / target_fps))
    duration_ms = int(1000 / target_fps)

    script = "https://cdnjs.cloudflare.com/ajax/libs/bodymovin/5.12.2/lottie.min.js"
    local_script = lottie_script_path()
    if local_script:
        script = local_script.as_uri()

    html_path = tgs_path + ".html"
    html = """<!DOCTYPE html>
<html>
<head>
<style>
  * { margin: 0; padding: 0; }
  body { background: transparent; width: 512px; height: 512px; overflow: hidden; }
  #lottie { width: 512px; height: 512px; }
</style>
</head>
<body>
<div id="lottie"></div>
<script src="LOTTIE_SCRIPT_PLACEHOLDER"></script>
<script>
  const data = LOTTIE_DATA_PLACEHOLDER;
  const anim = lottie.loadAnimation({
    container: document.getElementById("lottie"),
    renderer: "canvas",
    loop: false,
    autoplay: false,
    animationData: data
  });
  anim.addEventListener("DOMLoaded", () => {
    window._ready = true;
    window._totalFrames = anim.totalFrames;
  });
  window.goToFrame = function(f) { anim.goToAndStop(f, true); };
</script>
</body>
</html>""".replace("LOTTIE_SCRIPT_PLACEHOLDER", script).replace("LOTTIE_DATA_PLACEHOLDER", lottie_data)

    with open(html_path, "w") as f:
        f.write(html)

    frames = []
    try:
        browsers_path = playwright_browsers_path()
        if browsers_path:
            os.environ["PLAYWRIGHT_BROWSERS_PATH"] = str(browsers_path)
        with sync_playwright() as p:
            executable_path = chromium_executable_path()
            launch_options = {"executable_path": str(executable_path)} if executable_path else {}
            browser = p.chromium.launch(**launch_options)
            page = browser.new_page(viewport={"width": 512, "height": 512})
            page.goto("file://" + os.path.abspath(html_path))
            page.wait_for_function("window._ready === true", timeout=10000)
            total_frames = int(page.evaluate("window._totalFrames"))

            for i in range(0, total_frames, frame_step):
                page.evaluate("window.goToFrame(" + str(i) + ")")
                screenshot = page.screenshot(omit_background=True)
                img = Image.open(io.BytesIO(screenshot)).convert("RGBA")
                frames.append(img)

            browser.close()
    finally:
        if os.path.exists(html_path):
            os.remove(html_path)

    if not frames:
        return

    # 直接用 Pillow 合成 GIF，完全保留黑色像素和透明通道
    frames[0].save(
        gif_path,
        save_all=True,
        append_images=frames[1:],
        loop=0,
        duration=duration_ms,
        disposal=2,
        optimize=False
    )

def webp_to_gif(webp_path, gif_path):
    from PIL import Image
    img = Image.open(webp_path).convert("RGBA")
    img.save(gif_path, "GIF")


def run(url, output_root=None):
    pack_name = re.search(r'/addstickers/(\w+)', url)
    is_emoji = False
    if not pack_name:
        pack_name = re.search(r'/addemoji/(\w+)', url)
        is_emoji = True
    if not pack_name:
        print("❌ 链接格式不对，应为 https://t.me/addstickers/PackName 或 https://t.me/addemoji/PackName")
        sys.exit(1)
    pack_name = pack_name.group(1)

    try:
        resp = requests.get(f"{api_base()}/getStickerSet", params={"name": pack_name}, verify=False, proxies=get_proxies()).json()
    except Exception as e:
        raise RuntimeError(redact(e)) from None
    if not resp.get("ok"):
        print(f"❌ 获取表情包失败：{redact(resp.get('description'))}")
        sys.exit(1)

    stickers = resp["result"]["stickers"]
    total = len(stickers)
    pack_type = "Emoji" if is_emoji else "贴纸"
    print(f"📦 表情包：{pack_name}（{pack_type}），共 {total} 个\n")

    if not total:
        print("❌ 这个表情包是空的")
        return

    out_dir = ensure_output_root(output_root) / pack_name
    os.makedirs(out_dir, exist_ok=True)

    converted = 0
    for i, s in enumerate(stickers, 1):
        tag = "动态" if s.get("is_animated") else "视频" if s.get("is_video") else "静态"
        name = f"{i:03d}"
        print(f"[{i}/{total}] {tag} ", end="", flush=True)

        raw = None
        try:
            raw = download_file(s["file_id"], out_dir)
            gif = os.path.join(out_dir, f"{name}.gif")

            if s.get("is_animated"):
                tgs_to_gif(raw, gif)
            elif s.get("is_video"):
                webm_to_gif(raw, gif)
            else:
                webp_to_gif(raw, gif)

            converted += 1
            print(f"→ {name}.gif ✓")

        except Exception as e:
            print(f"→ 失败：{redact(e)}")

        finally:
            # 无论成功失败都清掉下载的原始文件，避免 .tgs/.webm 残留在输出目录
            if raw and os.path.exists(raw):
                os.remove(raw)

        time.sleep(0.2)

    if not converted:
        prune_empty_dir(out_dir)
        print("\n❌ 没有任何贴纸转换成功")
        return

    print(f"\n✅ 完成！{converted}/{total} 个 GIF 保存在 {out_dir}/")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("用法：python3 sticker2gif.py <表情包链接>")
        print("示例：python3 sticker2gif.py https://t.me/addstickers/PackName")
        sys.exit(1)
    run(sys.argv[1])
