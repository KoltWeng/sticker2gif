import json
import os
import subprocess
import sys
from pathlib import Path


APP_NAME = "Sticker2GIF"
DEFAULT_PROXY_PORT = "1082"


def is_frozen():
    return bool(getattr(sys, "frozen", False))


def app_root():
    if is_frozen():
        return Path.home() / APP_NAME
    return Path(__file__).resolve().parent


def config_path():
    return app_root() / "config.json"


def load_config():
    path = config_path()
    if not path.exists():
        return {"proxy_port": DEFAULT_PROXY_PORT, "telegram_bot_token": ""}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        if not isinstance(data, dict):
            raise ValueError("invalid config")
        return {
            "proxy_port": str(data.get("proxy_port", DEFAULT_PROXY_PORT)),
            "telegram_bot_token": str(data.get("telegram_bot_token", "")),
        }
    except Exception:
        return {"proxy_port": DEFAULT_PROXY_PORT, "telegram_bot_token": ""}


def save_config(proxy_port: str, telegram_bot_token: str):
    path = config_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "proxy_port": proxy_port.strip(),
        "telegram_bot_token": telegram_bot_token.strip(),
    }
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    return path


def bundle_root():
    if is_frozen():
        return Path(getattr(sys, "_MEIPASS", Path(sys.executable).resolve().parent))
    return Path(__file__).resolve().parent


def output_root():
    return app_root() / "output"


def ensure_output_root():
    path = output_root()
    path.mkdir(parents=True, exist_ok=True)
    return path


def open_folder(path):
    target = Path(path)
    target.mkdir(parents=True, exist_ok=True)

    if sys.platform == "darwin":
        subprocess.Popen(["open", str(target)])
    elif sys.platform.startswith("win"):
        os.startfile(str(target))
    else:
        subprocess.Popen(["xdg-open", str(target)])


def ffmpeg_cmd():
    binary = "ffmpeg.exe" if sys.platform.startswith("win") else "ffmpeg"
    bundled = bundle_root() / binary
    if bundled.exists():
        return str(bundled)

    if is_frozen():
        candidates = sorted(bundle_root().glob("ffmpeg*"))
        for candidate in candidates:
            if candidate.is_file() and (sys.platform.startswith("win") or os.access(candidate, os.X_OK)):
                return str(candidate)

    try:
        import imageio_ffmpeg

        return imageio_ffmpeg.get_ffmpeg_exe()
    except (ImportError, RuntimeError):
        pass

    return binary


def playwright_browsers_path():
    if is_frozen():
        return bundle_root() / "ms-playwright"
    return None


def lottie_script_path():
    if is_frozen():
        path = bundle_root() / "lottie.min.js"
    else:
        path = Path(__file__).resolve().parent / "vendor" / "lottie.min.js"
    return path if path.exists() else None


def chromium_executable_path():
    executable = "chrome-headless-shell.exe" if sys.platform.startswith("win") else "chrome-headless-shell"
    browsers = playwright_browsers_path() or (Path(__file__).resolve().parent / "vendor" / "ms-playwright")
    if not browsers.exists():
        return None

    matches = sorted(browsers.glob(f"chromium_headless_shell-*/**/{executable}"))
    for match in matches:
        if match.is_file():
            return match

    return None
