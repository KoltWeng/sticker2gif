# -*- mode: python ; coding: utf-8 -*-

from pathlib import Path
import sys

from PyInstaller.utils.hooks import collect_data_files


project_dir = Path.cwd()

datas = collect_data_files("customtkinter")
binaries = []

try:
    import imageio_ffmpeg

    ffmpeg_exe = Path(imageio_ffmpeg.get_ffmpeg_exe())
    if ffmpeg_exe.is_file():
        binaries.append((str(ffmpeg_exe), "."))
except Exception:
    pass

browser_dir = project_dir / "vendor" / "ms-playwright"
if browser_dir.exists():
    for headless_dir in browser_dir.glob("chromium_headless_shell-*"):
        datas.append((str(headless_dir), f"ms-playwright/{headless_dir.name}"))

lottie_script = project_dir / "vendor" / "lottie.min.js"
if lottie_script.exists():
    datas.append((str(lottie_script), "."))

icon_file = project_dir / "assets" / "Sticker2GIF.icns"
mac_icon = str(icon_file) if icon_file.exists() else None

a = Analysis(
    ["app.py"],
    pathex=[str(project_dir)],
    binaries=binaries,
    datas=datas,
    hiddenimports=["PIL._tkinter_finder"],
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    noarchive=False,
    optimize=0,
)
pyz = PYZ(a.pure)

if sys.platform == "darwin":
    exe = EXE(
        pyz,
        a.scripts,
        [],
        exclude_binaries=True,
        name="Sticker2GIF",
        debug=False,
        bootloader_ignore_signals=False,
        strip=False,
        upx=True,
        console=False,
        disable_windowed_traceback=False,
        target_arch=None,
        codesign_identity=None,
        entitlements_file=None,
    )
    coll = COLLECT(
        exe,
        a.binaries,
        a.datas,
        strip=False,
        upx=True,
        upx_exclude=[],
        name="Sticker2GIF",
    )
    app = BUNDLE(
        coll,
        name="Sticker2GIF.app",
        icon=mac_icon,
        bundle_identifier="com.wengshu.sticker2gif",
        info_plist={
            "CFBundleDisplayName": "翁叔表情包转GIF",
            "CFBundleName": "Sticker2GIF",
            "CFBundleShortVersionString": "1.1.0",
            "CFBundleVersion": "1.1.0",
            "NSHighResolutionCapable": True,
        },
    )
else:
    exe = EXE(
        pyz,
        a.scripts,
        a.binaries,
        a.datas,
        [],
        name="Sticker2GIF",
        debug=False,
        bootloader_ignore_signals=False,
        strip=False,
        upx=True,
        runtime_tmpdir=None,
        console=False,
        disable_windowed_traceback=False,
    )
