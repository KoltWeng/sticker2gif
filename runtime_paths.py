import json
import os
import socket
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


def settings_path():
    return Path.home() / APP_NAME / "settings.json"


def load_settings():
    """Read the settings file, returning an empty dict when missing or corrupt."""
    try:
        data = json.loads(settings_path().read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except (OSError, json.JSONDecodeError):
        return {}


def update_settings(**values):
    """Merge values into the settings file. Keys set to None are removed."""
    data = load_settings()
    for key, value in values.items():
        if value is None:
            data.pop(key, None)
        else:
            data[key] = value

    config_path = settings_path()
    config_path.parent.mkdir(parents=True, exist_ok=True)
    config_path.write_text(
        json.dumps(data, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    # 文件含 Bot Token，限制为仅当前用户可读写
    try:
        config_path.chmod(0o600)
    except OSError:
        pass
    return data


def selected_output_root():
    path = load_settings().get("output_root")
    if path:
        return Path(path).expanduser()
    return output_root()


def save_output_root(path):
    path = Path(path).expanduser()
    path.mkdir(parents=True, exist_ok=True)
    update_settings(output_root=str(path))
    return path


def saved_proxy_port():
    port = load_settings().get("proxy_port", "")
    port = str(port).strip()
    return port if port.isdigit() else ""


def save_proxy_port(port):
    port = str(port or "").strip()
    update_settings(proxy_port=port if port.isdigit() else None)
    return port


def saved_bot_token():
    token = load_settings().get("bot_token", "")
    return token.strip() if isinstance(token, str) else ""


def save_bot_token(token):
    token = (token or "").strip()
    update_settings(bot_token=token or None)
    return token


def proxy_is_reachable(port, host="127.0.0.1", timeout=1.5):
    """检测本地代理端口是否有程序在监听，避免把请求发给不存在的代理。"""
    try:
        port = int(str(port).strip())
    except (TypeError, ValueError):
        return False
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.settimeout(timeout)
        return sock.connect_ex((host, port)) == 0


def prune_empty_dir(path):
    """Remove the directory if it exists and is empty. Returns True when removed."""
    try:
        Path(path).rmdir()
        return True
    except OSError:
        return False


def ensure_output_root(path=None):
    path = Path(path) if path is not None else output_root()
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
