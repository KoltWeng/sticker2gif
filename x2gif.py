import math
import os
import re
import subprocess
import sys
import time
import warnings
from pathlib import Path
from urllib.parse import urlparse

import requests

warnings.filterwarnings("ignore")

from runtime_paths import ensure_output_root, ffmpeg_cmd

X_HOSTS = {
    "x.com",
    "twitter.com",
    "fxtwitter.com",
    "vxtwitter.com",
    "fixupx.com",
    "t.co",
}

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
    ),
    "Accept": "application/json, text/plain, */*",
    "Referer": "https://x.com/",
}


def _normalize_url(url: str) -> str:
    trimmed = url.strip()
    if trimmed and "://" not in trimmed:
        return f"https://{trimmed}"
    return trimmed


def _host_matches(host: str, domain: str) -> bool:
    return host == domain or host.endswith(f".{domain}")


def is_x_url(url: str) -> bool:
    trimmed = url.strip()
    if not trimmed:
        return False
    parsed = urlparse(_normalize_url(trimmed))
    host = (parsed.hostname or "").lower()
    if not host:
        return False
    return any(_host_matches(host, domain) for domain in X_HOSTS)


def get_proxies():
    port = os.environ.get("PROXY_PORT", "").strip()
    if port:
        proxy = f"http://127.0.0.1:{port}"
        return {"http": proxy, "https": proxy}

    https_proxy = os.environ.get("https_proxy") or os.environ.get("HTTPS_PROXY") or ""
    http_proxy = os.environ.get("http_proxy") or os.environ.get("HTTP_PROXY") or ""
    if http_proxy or https_proxy:
        return {
            "http": http_proxy or https_proxy,
            "https": https_proxy or http_proxy,
        }
    return {}


def expand_short_url(url: str, proxies=None) -> str:
    normalized = _normalize_url(url)
    parsed = urlparse(normalized)
    host = (parsed.hostname or "").lower()
    if not _host_matches(host, "t.co"):
        return normalized

    resp = requests.get(
        normalized,
        headers=HEADERS,
        timeout=15,
        allow_redirects=True,
        stream=True,
        verify=False,
        proxies=proxies if proxies is not None else get_proxies(),
    )
    final_url = resp.url
    resp.close()
    return final_url


def parse_tweet_url(url: str):
    normalized = _normalize_url(url)
    parsed = urlparse(normalized)
    host = (parsed.hostname or "").lower()
    if not host or not any(_host_matches(host, domain) for domain in X_HOSTS):
        raise ValueError(
            "链接格式不对，应为 https://x.com/用户名/status/帖子ID 或 https://twitter.com/用户名/status/帖子ID"
        )

    match = re.search(r"/(?:([^/]+)/)?(?:status|statuses)/(\d+)", parsed.path)
    if not match:
        raise ValueError(
            "链接中未找到帖子 ID，应为 https://x.com/用户名/status/帖子ID"
        )

    raw_user, tweet_id = match.group(1), match.group(2)
    username = None if not raw_user or raw_user.lower() in {"i", "web"} else raw_user
    return username, tweet_id


def syndication_token(tweet_id: str) -> str:
    """Compute the public embed syndication token for a tweet ID."""
    val = (int(tweet_id) / 1e15) * math.pi
    digits = "0123456789abcdefghijklmnopqrstuvwxyz"

    int_part = int(val)
    frac_part = val - int_part

    if int_part == 0:
        int_str = "0"
    else:
        int_chars = []
        n = int_part
        while n > 0:
            n, rem = divmod(n, 36)
            int_chars.append(digits[rem])
        int_str = "".join(reversed(int_chars))

    frac_chars = []
    f = frac_part
    for _ in range(11):
        f *= 36
        d = int(f)
        frac_chars.append(digits[d])
        f -= d
        if f == 0:
            break

    raw = f"{int_str}.{''.join(frac_chars)}"
    return re.sub(r"(0+|\.)", "", raw)


def _pick_best_mp4_variant(variants):
    mp4s = []
    for item in variants or []:
        url = item.get("url")
        if not url:
            continue
        content_type = (item.get("content_type") or "").lower()
        if "mp4" in content_type or ".mp4" in url.lower():
            bitrate = item.get("bitrate")
            mp4s.append((int(bitrate) if isinstance(bitrate, (int, float)) else 0, url))
    if not mp4s:
        return None
    mp4s.sort(key=lambda pair: pair[0], reverse=True)
    return mp4s[0][1]


def _extract_syndication_media(data: dict):
    media_list = data.get("mediaDetails")
    if not media_list:
        media_list = (data.get("extended_entities") or {}).get("media") or []

    gifs = []
    seen = set()
    skipped_videos = 0
    skipped_photos = 0

    for item in media_list:
        mtype = (item.get("type") or "").lower()
        if mtype == "animated_gif":
            variants = (item.get("video_info") or {}).get("variants") or []
            mp4_url = _pick_best_mp4_variant(variants)
            if mp4_url and mp4_url not in seen:
                seen.add(mp4_url)
                orig = item.get("original_info") or {}
                gifs.append(
                    {
                        "url": mp4_url,
                        "width": orig.get("width"),
                        "height": orig.get("height"),
                    }
                )
        elif mtype == "video":
            skipped_videos += 1
        elif mtype in {"photo", "image"}:
            skipped_photos += 1

    return gifs, skipped_videos, skipped_photos


def _parse_syndication_payload(data: dict, tweet_id: str, username=None):
    if not isinstance(data, dict):
        raise ValueError("Syndication 返回数据格式异常")
    if data.get("__typename") == "TweetTombstone" or not (
        data.get("id_str") or data.get("mediaDetails") or data.get("text")
    ):
        raise ValueError("Syndication 未返回有效帖子内容（可能受限或不存在）")

    gifs, skipped_videos, skipped_photos = _extract_syndication_media(data)
    quoted = data.get("quoted_tweet") or {}
    quoted_gifs, _, _ = _extract_syndication_media(quoted) if isinstance(quoted, dict) else ([], 0, 0)

    author = (data.get("user") or {}).get("screen_name") or username or ""
    return {
        "tweet_id": str(data.get("id_str") or tweet_id),
        "author": author,
        "gifs": gifs,
        "skipped_videos": skipped_videos,
        "skipped_photos": skipped_photos,
        "quoted_has_gif": bool(quoted_gifs),
        "source": "syndication",
    }


def _extract_fxtwitter_media(tweet: dict):
    media = tweet.get("media") or {}
    items = media.get("all")
    if items is None:
        items = list(media.get("videos") or []) + list(media.get("photos") or [])

    gifs = []
    seen = set()
    skipped_videos = 0
    skipped_photos = 0

    for item in items:
        mtype = (item.get("type") or "").lower()
        if mtype in {"gif", "animated_gif"}:
            mp4_url = item.get("url") or _pick_best_mp4_variant(item.get("variants") or [])
            if mp4_url and mp4_url not in seen:
                seen.add(mp4_url)
                gifs.append(
                    {
                        "url": mp4_url,
                        "width": item.get("width"),
                        "height": item.get("height"),
                    }
                )
        elif mtype == "video":
            skipped_videos += 1
        elif mtype in {"photo", "image"}:
            skipped_photos += 1

    return gifs, skipped_videos, skipped_photos


def _parse_fxtwitter_payload(data: dict, tweet_id: str, username=None):
    if not isinstance(data, dict) or data.get("code") != 200 or not isinstance(data.get("tweet"), dict):
        msg = data.get("message") if isinstance(data, dict) else "未知错误"
        raise ValueError(f"FxTwitter 返回异常：{msg}")

    tweet = data["tweet"]
    gifs, skipped_videos, skipped_photos = _extract_fxtwitter_media(tweet)
    quote = tweet.get("quote") or {}
    quoted_gifs, _, _ = _extract_fxtwitter_media(quote) if isinstance(quote, dict) else ([], 0, 0)

    author = (tweet.get("author") or {}).get("screen_name") or username or ""
    return {
        "tweet_id": str(tweet.get("id") or tweet_id),
        "author": author,
        "gifs": gifs,
        "skipped_videos": skipped_videos,
        "skipped_photos": skipped_photos,
        "quoted_has_gif": bool(quoted_gifs),
        "source": "fxtwitter",
    }


def _parse_vxtwitter_payload(data: dict, tweet_id: str, username=None):
    if not isinstance(data, dict) or not (data.get("tweetID") or "media_extended" in data):
        raise ValueError("VxTwitter 返回数据格式异常")

    items = data.get("media_extended") or []
    gifs = []
    seen = set()
    skipped_videos = 0
    skipped_photos = 0

    for item in items:
        mtype = (item.get("type") or "").lower()
        if mtype in {"gif", "animated_gif"}:
            mp4_url = item.get("url")
            if mp4_url and mp4_url not in seen:
                seen.add(mp4_url)
                size = item.get("size") or {}
                gifs.append(
                    {
                        "url": mp4_url,
                        "width": size.get("width"),
                        "height": size.get("height"),
                    }
                )
        elif mtype == "video":
            skipped_videos += 1
        elif mtype in {"image", "photo"}:
            skipped_photos += 1

    author = data.get("user_screen_name") or username or ""
    return {
        "tweet_id": str(data.get("tweetID") or tweet_id),
        "author": author,
        "gifs": gifs,
        "skipped_videos": skipped_videos,
        "skipped_photos": skipped_photos,
        "quoted_has_gif": False,
        "source": "vxtwitter",
    }


def fetch_from_syndication(tweet_id: str, username=None, proxies=None):
    token = syndication_token(tweet_id)
    resp = requests.get(
        "https://cdn.syndication.twimg.com/tweet-result",
        params={"id": tweet_id, "lang": "en", "token": token},
        headers=HEADERS,
        timeout=15,
        verify=False,
        proxies=proxies if proxies is not None else get_proxies(),
    )
    if resp.status_code != 200:
        raise RuntimeError(f"Syndication HTTP {resp.status_code}")
    return _parse_syndication_payload(resp.json(), tweet_id, username=username)


def fetch_from_fxtwitter(tweet_id: str, username=None, proxies=None):
    user_part = username or "i"
    resp = requests.get(
        f"https://api.fxtwitter.com/{user_part}/status/{tweet_id}",
        headers=HEADERS,
        timeout=15,
        verify=False,
        proxies=proxies if proxies is not None else get_proxies(),
    )
    if resp.status_code != 200:
        raise RuntimeError(f"FxTwitter HTTP {resp.status_code}")
    return _parse_fxtwitter_payload(resp.json(), tweet_id, username=username)


def fetch_from_vxtwitter(tweet_id: str, username=None, proxies=None):
    user_part = username or "Twitter"
    resp = requests.get(
        f"https://api.vxtwitter.com/{user_part}/status/{tweet_id}",
        headers=HEADERS,
        timeout=15,
        verify=False,
        proxies=proxies if proxies is not None else get_proxies(),
    )
    if resp.status_code != 200:
        raise RuntimeError(f"VxTwitter HTTP {resp.status_code}")
    return _parse_vxtwitter_payload(resp.json(), tweet_id, username=username)


def fetch_tweet_media(tweet_id: str, username=None, proxies=None):
    errors = []
    for name, fetcher in (
        ("Syndication", fetch_from_syndication),
        ("FxTwitter", fetch_from_fxtwitter),
        ("VxTwitter", fetch_from_vxtwitter),
    ):
        try:
            return fetcher(tweet_id, username=username, proxies=proxies)
        except Exception as exc:
            errors.append(f"{name}: {exc}")

    detail = "；".join(errors)
    raise RuntimeError(
        f"获取 X 帖子信息失败，请检查链接是否有效以及代理设置（{detail}）"
    )


def download_media(url: str, dest_path, proxies=None):
    dest = Path(dest_path)
    last_err = None
    for attempt in range(4):
        try:
            with requests.get(
                url,
                headers=HEADERS,
                timeout=30,
                stream=True,
                verify=False,
                proxies=proxies if proxies is not None else get_proxies(),
            ) as resp:
                if resp.status_code != 200:
                    raise RuntimeError(f"下载失败，HTTP {resp.status_code}")
                with open(dest, "wb") as f:
                    for chunk in resp.iter_content(chunk_size=16384):
                        if chunk:
                            f.write(chunk)
            return str(dest)
        except Exception as exc:
            last_err = exc
            if attempt < 3:
                print(f"重试({attempt + 1}/3)...", end=" ", flush=True)
                time.sleep(1.5)
    raise last_err


def mp4_to_gif(mp4_path, gif_path):
    """Convert an X animated_gif MP4 to GIF while preserving original resolution and FPS."""
    mp4 = str(mp4_path)
    gif = str(gif_path)
    palette = f"{gif}.palette.png"
    ffmpeg = ffmpeg_cmd()

    try:
        gen = subprocess.run(
            [
                ffmpeg,
                "-y",
                "-i",
                mp4,
                "-vf",
                "palettegen=max_colors=256:stats_mode=diff",
                palette,
            ],
            capture_output=True,
            text=True,
        )
        if gen.returncode != 0 or not os.path.exists(palette):
            err = (gen.stderr or "").strip().splitlines()
            msg = err[-1] if err else f"退出码 {gen.returncode}"
            raise RuntimeError(f"ffmpeg 生成调色板失败：{msg}")

        conv = subprocess.run(
            [
                ffmpeg,
                "-y",
                "-i",
                mp4,
                "-i",
                palette,
                "-lavfi",
                "[0:v][1:v] paletteuse=dither=sierra2_4a:diff_mode=rectangle",
                "-loop",
                "0",
                gif,
            ],
            capture_output=True,
            text=True,
        )
        if conv.returncode != 0 or not os.path.exists(gif):
            err = (conv.stderr or "").strip().splitlines()
            msg = err[-1] if err else f"退出码 {conv.returncode}"
            raise RuntimeError(f"ffmpeg 合成 GIF 失败：{msg}")
    finally:
        if os.path.exists(palette):
            os.remove(palette)


def _format_size(num_bytes: int) -> str:
    if num_bytes >= 1024 * 1024:
        return f"{num_bytes / (1024 * 1024):.2f} MB"
    return f"{num_bytes / 1024:.1f} KB"


def _pack_folder_name(author: str, tweet_id: str) -> str:
    safe_author = re.sub(r"[^A-Za-z0-9_]+", "", author or "").strip("_")
    if safe_author:
        return f"x_{safe_author}_{tweet_id}"
    return f"x_{tweet_id}"


def run(url: str, output_root=None):
    proxies = get_proxies()
    resolved_url = expand_short_url(url, proxies=proxies)
    username, tweet_id = parse_tweet_url(resolved_url)

    print("🔍 读取 X (Twitter) 帖子信息...")
    info = fetch_tweet_media(tweet_id, username=username, proxies=proxies)
    gifs = info["gifs"]
    author = info.get("author") or username or ""

    label = f"@{author} / {info['tweet_id']}" if author else info["tweet_id"]
    print(f"📦 X 帖子：{label}")

    if not gifs:
        skipped = []
        if info.get("skipped_videos"):
            skipped.append(f"{info['skipped_videos']} 个普通视频")
        if info.get("skipped_photos"):
            skipped.append(f"{info['skipped_photos']} 张静态图")

        if skipped:
            print(f"❌ 这个帖子没有 GIF 动图（仅包含{'、'.join(skipped)}，已跳过）")
        else:
            print("❌ 这个帖子没有包含 GIF 动图")

        if info.get("quoted_has_gif"):
            print("💡 检测到引用的原帖包含 GIF 动图，如需导出请直接粘贴原帖链接")
        return

    out_dir = ensure_output_root(output_root) / _pack_folder_name(author, info["tweet_id"])
    os.makedirs(out_dir, exist_ok=True)

    total = len(gifs)
    print(f"🎭 找到 {total} 个 GIF 动图（保留原尺寸与帧率）\n")

    succeeded = 0
    for i, item in enumerate(gifs, 1):
        gif_name = f"{i:03d}.gif"
        tmp_mp4 = out_dir / f".tmp_{i:03d}.mp4"
        gif_path = out_dir / gif_name
        print(f"[{i}/{total}] GIF ", end="", flush=True)

        try:
            download_media(item["url"], tmp_mp4, proxies=proxies)
            mp4_to_gif(tmp_mp4, gif_path)
            size_str = _format_size(gif_path.stat().st_size)
            print(f"→ {gif_name} ({size_str}) ✓")
            succeeded += 1
        except Exception as exc:
            print(f"→ 失败：{exc}")
        finally:
            if tmp_mp4.exists():
                tmp_mp4.unlink()

    if succeeded:
        print(f"\n✅ 完成！已导出 {succeeded}/{total} 个 GIF，保存在 {out_dir}/")
    else:
        print("\n❌ 全部导出失败，请检查日志信息")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("用法：python3 x2gif.py <X 帖子链接>")
        print("示例：python3 x2gif.py https://x.com/username/status/1234567890")
        sys.exit(1)
    try:
        run(sys.argv[1])
    except Exception as exc:
        print(f"❌ {exc}")
        sys.exit(1)
