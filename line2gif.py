import warnings
warnings.filterwarnings('ignore')
import os
import re
import shutil
import subprocess
import tempfile
import time
import zipfile

import requests

from runtime_paths import ensure_output_root, ffmpeg_cmd, prune_empty_dir

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
}


def get_pack_id(url):
    m = re.search(r'/product/(\d+)', url)
    if not m:
        raise ValueError("链接格式不对，应为 https://store.line.me/stickershop/product/12345678/...")
    return m.group(1)


def get_metadata(pack_id):
    url = f"https://stickershop.line-scdn.net/stickershop/v1/product/{pack_id}/iphone/productInfo.meta"
    r = requests.get(url, headers=HEADERS, timeout=15, verify=False)
    if r.status_code != 200:
        raise Exception(f"获取表情包信息失败，状态码：{r.status_code}")
    return r.json()


def download_zip(pack_id, zip_type, save_dir):
    url = f"https://stickershop.line-scdn.net/stickershop/v1/product/{pack_id}/iphone/{zip_type}@2x.zip"
    print(f"📥 下载表情包 ZIP ({zip_type})...")
    r = requests.get(url, headers=HEADERS, timeout=60, stream=True, verify=False)
    if r.status_code != 200:
        raise Exception(f"下载失败，状态码：{r.status_code}")
    zip_path = os.path.join(save_dir, "pack.zip")
    with open(zip_path, "wb") as f:
        for chunk in r.iter_content(chunk_size=8192):
            f.write(chunk)
    return zip_path


def apng_to_gif(apng_path, gif_path):
    from PIL import Image

    # 第一步：用 Pillow 读所有帧和 duration
    src = Image.open(apng_path)
    rgba_frames = []
    durations = []
    try:
        while True:
            rgba_frames.append(src.copy().convert("RGBA"))
            durations.append(int(src.info.get("duration", 100)))
            src.seek(src.tell() + 1)
    except EOFError:
        pass

    if not rgba_frames:
        return

    # 第二步：逐帧保存为 PNG 序列
    frames_dir = apng_path + "_frames"
    os.makedirs(frames_dir, exist_ok=True)
    palette = gif_path.replace(".gif", "_palette.png")
    try:
        for i, f in enumerate(rgba_frames):
            f.save(os.path.join(frames_dir, f"frame_{i:04d}.png"))

        # 第三步：ffmpeg 生成调色板和 GIF
        subprocess.run([
            ffmpeg_cmd(), "-y",
            "-i", os.path.join(frames_dir, "frame_%04d.png"),
            "-vf", "palettegen=max_colors=256:reserve_transparent=1:stats_mode=diff",
            palette
        ], capture_output=True)

        subprocess.run([
            ffmpeg_cmd(), "-y",
            "-i", os.path.join(frames_dir, "frame_%04d.png"),
            "-i", palette,
            "-lavfi", "[0:v][1:v] paletteuse=dither=none:new=1:alpha_threshold=128",
            "-loop", "0",
            gif_path
        ], capture_output=True)

        # 第四步：用 Pillow 重新写入正确 duration
        result = Image.open(gif_path)
        result_frames = []
        try:
            while True:
                result_frames.append(result.copy())
                result.seek(result.tell() + 1)
        except EOFError:
            pass

        if result_frames:
            result_frames[0].save(
                gif_path,
                save_all=True,
                append_images=result_frames[1:],
                loop=0,
                duration=durations[:len(result_frames)],
                disposal=2,
                optimize=False
            )
    finally:
        shutil.rmtree(frames_dir, ignore_errors=True)
        if os.path.exists(palette):
            os.remove(palette)

def run(url, output_root=None):
    pack_id = get_pack_id(url)

    print(f"🔍 读取表情包信息...")
    meta = get_metadata(pack_id)
    pack_name = meta.get("title", {}).get("en", pack_id) or pack_id
    has_animation = meta.get("hasAnimation", False)
    has_popup = meta.get("hasPopupBubble", False) or meta.get("hasPopup", False)

    print(f"📦 表情包：{pack_name}")

    if not has_animation and not has_popup:
        print("❌ 这个表情包没有动态贴纸，全是静态图")
        return

    # 下载和解压都在临时目录进行，失败时不会在输出目录留下残留
    work_dir = tempfile.mkdtemp(prefix=f"line_{pack_id}_")
    try:
        zip_path = download_zip(pack_id, "stickerpack", work_dir)

        print(f"📦 解压中...")
        extract_dir = os.path.join(work_dir, "extracted")
        with zipfile.ZipFile(zip_path, "r") as z:
            z.extractall(extract_dir)
        os.remove(zip_path)

        anim_dir = os.path.join(extract_dir, "animation@2x")
        if not os.path.exists(anim_dir):
            anim_dir = os.path.join(extract_dir, "animation")
        if not os.path.exists(anim_dir):
            print("❌ ZIP 里没有找到动态贴纸文件夹")
            return

        apng_files = sorted([f for f in os.listdir(anim_dir) if f.endswith(".png")])
        total = len(apng_files)
        if not total:
            print("❌ 动态贴纸文件夹是空的")
            return

        print(f"🎭 找到 {total} 个动态贴纸\n")

        out_dir = ensure_output_root(output_root) / f"line_{pack_id}"
        os.makedirs(out_dir, exist_ok=True)

        converted = 0
        for i, fname in enumerate(apng_files, 1):
            apng_path = os.path.join(anim_dir, fname)
            gif_name = f"{i:03d}.gif"
            gif_path = os.path.join(out_dir, gif_name)
            print(f"[{i}/{total}] 转换 ", end="", flush=True)
            try:
                apng_to_gif(apng_path, gif_path)
                converted += 1
                print(f"-> {gif_name} ✓")
            except Exception as e:
                print(f"-> 失败：{e}")
            time.sleep(0.05)

        if not converted:
            prune_empty_dir(out_dir)
            print("\n❌ 没有任何贴纸转换成功")
            return

        print(f"\n✅ 完成！{converted}/{total} 个 GIF 保存在 {out_dir}/")
    finally:
        shutil.rmtree(work_dir, ignore_errors=True)


if __name__ == "__main__":
    import sys
    if len(sys.argv) < 2:
        print("用法：python3 line2gif.py <表情包链接>")
        sys.exit(1)
    run(sys.argv[1])
