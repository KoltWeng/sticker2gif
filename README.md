# 翁叔表情包转 GIF / Sticker2GIF

> 在本地把 Telegram、LINE 和 X (Twitter) 的表情与 GIF 动图批量导出为 GIF 文件（macOS 桌面版）。 / Batch export Telegram, LINE, and X (Twitter) stickers/GIFs to GIF locally on macOS desktop.

---

## 项目简介 / Project Overview

这是一个面向 macOS 的本地桌面转换工具（同时支持命令行），可打包为可直接拖拽安装到「应用程序」的 `.dmg` 安装包。粘贴 Telegram、LINE 表情包链接或 X (Twitter) 帖子链接后，程序会自动识别平台、下载原始素材，并按格式转换成 GIF。

This is a local macOS desktop tool (with CLI support) that can be packaged as a drag-to-Applications `.dmg` installer. Paste a Telegram/LINE sticker-pack URL or an X (Twitter) post URL, and the app automatically detects the platform, downloads source media, and exports GIF files locally.

---

## 支持平台 / Supported Platforms

| 平台 / Platform | 链接格式 / URL format | 源格式 / Source formats | 说明 / Notes |
|---|---|---|---|
| Telegram | `https://t.me/addstickers/PackName` <br> `https://t.me/addemoji/PackName` | `.tgs` / `.webm` / `.webp` | 支持贴纸和 emoji 包；需填写 Bot Token。 / Supports sticker and emoji packs; requires Bot Token. |
| LINE | `https://store.line.me/stickershop/product/12345678/...` | 动态 APNG / Animated APNG | 仅转换动态贴纸，静态包会跳过。 / Only animated stickers are converted; static packs are skipped. |
| X (Twitter) | `https://x.com/user/status/1234567890` <br> `https://twitter.com/user/status/1234567890` | 帖子 GIF（`animated_gif` MP4） | 无需登录或 API Key；仅导出 GIF 动图（跳过普通视频与静态图），尽量保留原尺寸与帧率。 / No login or API key needed; exports `animated_gif` only, preserving original resolution and FPS. |

---

## 功能 / Features

- 自动识别 Telegram、LINE 和 X (Twitter) 链接 / Auto-detects Telegram, LINE, and X (Twitter) URLs
- X (Twitter) 帖子 GIF 自动提取与高清转 GIF（保留原尺寸与帧率，跳过普通视频与静态图） / Extracts X `animated_gif` attachments and converts to GIF at original resolution and FPS
- 支持图形界面（GUI）和命令行（CLI），并提供在线网页版（`web/`） / Supports GUI, CLI, and web edition (`web/`)
- 支持代理端口配置（默认直连，转换前预检端口可达性并自动记住） / Proxy port support with direct connection default, reachability pre-check, and persistence
- Telegram Bot Token 可在 GUI 中填写，填一次即自动记住 / Telegram Bot Token can be entered once in the GUI and is remembered
- 可在 GUI 中自由选择输出目录并记住上次选择，支持一键打开输出文件夹 / Configurable remembered output directory and one-click open folder
- 转换日志实时显示（自动脱敏防泄露 Token） / Live conversion log with token redaction
- 支持构建 macOS `.dmg` 拖拽安装包与 `.app` 应用程序 / Builds macOS `.dmg` installer and standalone `.app` bundle

---

## 支持作者 / Support

如果这个项目帮到了你，欢迎用微信支付赞赏支持后续维护。 / If this project helps you, you can support future maintenance via WeChat Pay.

<img src="assets/wechat-pay.jpg" alt="WeChat Pay QR Code" width="280">

---

## 微信公众号 / WeChat Official Account

作者也运营了一个动态表情包分享公众号：**翁叔表情包**。欢迎微信扫码关注，获取更多动态表情包资源。 / The author also runs a WeChat official account for animated sticker sharing: **翁叔表情包**. Scan the QR code with WeChat to follow it.

<img src="assets/wechat-official-account.jpg" alt="翁叔表情包 WeChat Official Account QR Code" width="280">

---

## 项目结构 / Project Structure

```text
sticker2gif/
├── assets/                 # 应用图标与 README 图片资源 / App icon and README assets
├── app.py                  # 桌面图形界面 / Desktop GUI app
├── sticker2gif.py          # Telegram 转换逻辑 / Telegram converter
├── line2gif.py             # LINE 转换逻辑 / LINE converter
├── x2gif.py                # X (Twitter) GIF 转换逻辑 / X (Twitter) GIF converter
├── runtime_paths.py        # 路径、配置持久化和打包辅助 / Runtime path & config helpers
├── requirements.txt        # Python 依赖 / Python dependencies
├── sticker2gif.spec        # PyInstaller macOS 应用打包配置 / PyInstaller config
├── scripts/build_macos.sh  # macOS .app / .dmg 构建脚本 / macOS build script
└── output/                 # 输出目录 / Output directory
```

---

## 运行环境 / Requirements

### 系统 / System

- macOS 11 或更高版本，或 Windows 10/11 / macOS 11 or later, or Windows 10/11
- Python 3.12+ / Python 3.12+
- Homebrew（macOS 推荐）/ Homebrew (recommended on macOS)

### Python 依赖 / Python packages

```bash
pip3 install -r requirements.txt
playwright install chromium --only-shell
```

说明：`tkinter` 通常随 Python 自带；Telegram 的 `.tgs` 渲染依赖 `playwright` 和 Chromium；`imageio-ffmpeg` 会提供可移植的 ffmpeg。打包时会额外下载 Lottie Web 脚本。/ Note: `tkinter` usually ships with Python; Telegram `.tgs` rendering depends on `playwright` and Chromium; `imageio-ffmpeg` provides a portable ffmpeg binary. Packaging also downloads the Lottie Web script.

### 代理设置 / Proxy

Telegram API 与 X (Twitter) 在部分网络环境下需要本地代理。GUI 里的代理端口**默认留空表示直连**，只在需要 HTTP 代理时填写；填过一次会被记住。如果代理是 TUN / 增强模式，通常不需要填端口。也可以在终端里设置 `http_proxy` 和 `https_proxy`。LINE 通常不需要代理。 / Telegram API and X (Twitter) may require a local proxy in restricted networks. In the GUI the proxy port is **empty by default, meaning a direct connection**; fill it in only when you need an HTTP proxy, and it will be remembered. If your proxy runs in TUN mode you usually do not need a port.

点击“开始转换”前，程序会先检测填写的端口是否有程序监听，端口不通时会直接提示，而不是抛出网络错误堆栈。 / Before conversion starts, the app checks whether anything is listening on the given port and reports a clear message instead of a network stack trace.

---

## 获取与安装方式 / Installation (macOS)

### 普通用户 / For regular users

从 GitHub Releases 或本地构建产物中获取 macOS 安装镜像：

- **推荐**：双击 `Sticker2GIF-macOS.dmg`，将 `Sticker2GIF.app` 拖拽到 `Applications`（应用程序）文件夹即可完成安装。
- **绿色压缩包**：也可以解压 `Sticker2GIF-macOS.zip` 后直接双击 `Sticker2GIF.app`。

第一次打开时，如果 macOS 提示“无法验证开发者”，请右键点击 `Sticker2GIF.app` 选择“打开”，或在「系统设置 → 隐私与安全性」中点击“仍要打开”。

### 开发者 / For developers

你也可以从源码运行。 / You can also run from source.

---

## 源码运行 / Run from Source

### 1. 安装 Python / Install Python

macOS 可使用 Homebrew 安装 Python；Windows 可使用 python.org 安装包。 / On macOS, install Python with Homebrew; on Windows, use the installer from python.org.

```bash
brew install python
```

### 2. 安装 Python 依赖 / Install Python packages

```bash
pip3 install -r requirements.txt
playwright install chromium --only-shell
```

### 3. 配置 Telegram Token / Configure the Telegram token

Telegram 转换需要 Bot Token。GUI 用户可以在“高级设置”里填写；命令行用户可以设置环境变量： / Telegram conversion requires a Bot Token. GUI users can enter it under “高级设置”; CLI users can set an environment variable:

```bash
export TELEGRAM_BOT_TOKEN="你的 Telegram Bot Token"
```

### 4. 启动 GUI / Launch the GUI

```bash
python3 app.py
```

源码模式下直接运行 `python3 app.py`。发布版本建议使用 GitHub Releases 里的 `.app` / `.exe`。 / Run `python3 app.py` directly in source mode. For regular use, prefer the packaged `.app` / `.exe` from GitHub Releases.

---

## 打包发布 / Packaging for Releases

本项目使用 PyInstaller 生成桌面程序。推荐做法是：源码提交到 GitHub，`.app` / `.exe` 放到 GitHub Releases，不把大体积二进制提交进仓库。 / This project uses PyInstaller to build desktop apps. The recommended workflow is to keep source code in the repository and publish `.app` / `.exe` artifacts through GitHub Releases instead of committing large binaries.

### macOS 安装包构建 / Build macOS Installer

```bash
bash scripts/build_macos.sh
```

生成结果： / Output:

```text
release/Sticker2GIF-macOS.dmg   # macOS 拖拽安装包（含 Applications 快捷方式）
release/Sticker2GIF-macOS.zip   # 独立 .app 压缩包
```

说明：构建脚本会自动准备 Chromium headless shell、Lottie Web 脚本，并通过 `sticker2gif.spec` 将 `imageio-ffmpeg` 内置的 `ffmpeg` 一并打包进 `Sticker2GIF.app`。

### 自动发布 / Automated Releases

推送形如 `v1.1.0` 的 Git tag 后，GitHub Actions 会在 macOS runner 上构建 `.dmg` 与 `.zip`，并自动创建 GitHub Release。

```bash
git tag v1.1.0
git push origin v1.1.0
```

---

## 使用方法 / Usage

### 图形界面 / GUI

1. 双击 `Sticker2GIF.app` / `Sticker2GIF.exe`，或源码模式下运行 `python3 app.py` / Double-click `Sticker2GIF.app` / `Sticker2GIF.exe`, or run `python3 app.py` in source mode
2. 粘贴 Telegram 或 LINE 表情包链接 / Paste a Telegram or LINE sticker-pack URL
3. 需要 HTTP 代理时在“高级设置”里填写端口，留空则直连；填过会被记住 / Fill in the proxy port under “高级设置” only if you need an HTTP proxy — leave it empty for a direct connection; it is remembered
4. 使用 Telegram 时在“高级设置”中填写 Bot Token，只需填一次，之后会自动恢复；清空输入框即可删除 / Enter the Bot Token under “高级设置” when using Telegram — only once, it is restored automatically afterwards; clear the field to delete it
5. 如需更改保存位置，点击“选择…”并选取输出目录；App 会记住上次选择 / To change where files are saved, click “选择…” and choose an output directory; the app remembers it
6. 点击“开始转换” / Click “开始转换”
7. 等待日志完成 / Wait for the log to finish
8. 点击“打开输出文件夹”查看结果 / Click “打开输出文件夹” to view the result

### 命令行 / CLI

Telegram：

```bash
python3 sticker2gif.py "https://t.me/addstickers/GreenBun"
```

命令行运行 Telegram 前需要设置 Token： / Set the token before using Telegram from CLI:

```bash
export TELEGRAM_BOT_TOKEN="你的 Telegram Bot Token"
```

LINE：

```bash
python3 line2gif.py "https://store.line.me/stickershop/product/12345678/zh-Hant"
```

X (Twitter)：

```bash
python3 x2gif.py "https://x.com/username/status/1234567890"
```

如果需要代理，可以先在终端中设置： / If you need a proxy, set it in the terminal first:

```bash
export http_proxy=http://127.0.0.1:1082
export https_proxy=http://127.0.0.1:1082
```

---

## 输出位置 / Output Location

- 默认位置 / Default location:
  - 源码运行 / Source mode: `output/PackName/`、`output/line_<product_id>/` 或 `output/x_<author>_<tweet_id>/`
  - 安装版程序 / Installed app: `~/Sticker2GIF/output/PackName/`、`~/Sticker2GIF/output/line_<product_id>/` 或 `~/Sticker2GIF/output/x_<author>_<tweet_id>/`
- 在 GUI 中选择输出目录后，结果将保存到该目录对应的子目录，并在下次启动时自动恢复。 / After choosing an output directory in the GUI, results are saved into its matching subdirectory and restored on next launch.

输出文件按 `001.gif`、`002.gif` 这样的顺序命名。 / Output files are numbered sequentially as `001.gif`, `002.gif`, and so on.

---

## 工作原理 / How It Works

### X (Twitter)

1. 自动识别 `x.com` / `twitter.com` / `t.co` 等链接并提取帖子 ID
2. 依次通过公开元数据接口（Syndication / FxTwitter / VxTwitter）获取帖子媒体信息（无需登录或 API Key）
3. 仅筛选 `animated_gif` 类型（跳过普通视频与静态图），下载其原始 MP4 文件
4. 使用 ffmpeg 调色板两遍法保留原始分辨率和帧率合成循环 GIF，并清理临时文件

### Telegram

1. 解析 `PackName` / Parse `PackName`
2. 调用 Telegram API 获取表情包信息 / Call the Telegram API to fetch pack metadata
3. 下载原始文件（`.tgs`、`.webm`、`.webp`） / Download the original files (`.tgs`, `.webm`, `.webp`)
4. 按格式转换成 GIF / Convert each format to GIF
5. 删除临时文件 / Remove temporary files

`.tgs` 动画使用 Playwright + Chromium 逐帧截图，再用 Pillow 合成 GIF。`.webm` 使用 ffmpeg 调色板两遍法。`.webp` 直接用 Pillow 转换。 / `.tgs` animations are rendered frame by frame with Playwright + Chromium and then stitched into GIF with Pillow. `.webm` uses ffmpeg's two-pass palette workflow. `.webp` is converted directly with Pillow.

### LINE

1. 解析 Product ID / Parse the product ID
2. 读取 `productInfo.meta` / Read `productInfo.meta`
3. 下载 `stickerpack@2x.zip` / Download `stickerpack@2x.zip`
4. 解压并定位 `animation@2x` 目录 / Extract and locate the `animation@2x` directory
5. 将 APNG 转成 GIF / Convert APNG to GIF

LINE 动态贴纸会先拆出逐帧 PNG，再用 ffmpeg 调色板合成 GIF，并写回原始帧时长。 / LINE animated stickers are split into PNG frames, converted via ffmpeg palette generation, and then written back with the original frame timings.

---

## 常见问题 / FAQ

**Q: 为什么 Telegram 需要代理？ / Why does Telegram need a proxy?**  
A: 取决于你的网络环境。脚本支持通过本地代理访问 Telegram API。 / It depends on your network. The scripts support Telegram API access through a local proxy.

**Q: 报错 `Unable to connect to proxy ... Connection refused` 怎么办？ / What about `Unable to connect to proxy ... Connection refused`?**  
A: 这是连不上你填的本地代理端口，不是 Telegram 的问题。确认代理软件已启动且端口一致，或者清空端口框改用直连。 / This means the local proxy port you entered is unreachable — not a Telegram problem. Make sure your proxy app is running on that port, or clear the port field to connect directly.

**Q: 为什么要自己填写 Telegram Bot Token？ / Why do I need to enter my own Telegram Bot Token?**  
A: GitHub 项目不应该公开内置私人 Token。你可以通过 Telegram 的 `@BotFather` 创建自己的 Bot Token。 / A GitHub project should not publish a private token. You can create your own Bot Token with Telegram `@BotFather`.

**Q: Token 保存在哪里？ / Where is the token stored?**  
A: 保存在本机 `~/Sticker2GIF/settings.json`（文件权限为仅当前用户可读写），不会上传到任何服务器。清空 GUI 里的输入框即可删除。 / It is stored locally in `~/Sticker2GIF/settings.json` with owner-only file permissions and is never uploaded anywhere. Clear the field in the GUI to remove it.

**Q: 为什么 LINE 静态包没有输出？ / Why are LINE static packs not exported?**  
A: 当前实现只转换动态贴纸，静态贴纸会直接跳过。 / The current implementation only converts animated stickers; static packs are skipped.

**Q: 为什么 `.tgs` 转换比较慢？ / Why is `.tgs` conversion slow?**  
A: `.tgs` 需要先渲染成逐帧图像，再合成为 GIF，这是最耗时的部分。 / `.tgs` must be rendered frame by frame before being assembled into a GIF, which is the slowest part.

**Q: 打不开窗口怎么办？ / What if the window does not open?**  
A: 先在终端直接运行 `python3 app.py` 查看报错，通常能更快定位环境依赖问题。 / Run `python3 app.py` directly in Terminal to inspect the error; this usually exposes dependency issues faster.

---

## 备注 / Notes

- 这是本地工具，不会把转换结果上传到云端。 / This is a local tool and does not upload conversion results to the cloud.
- 项目默认面向 macOS 和 Windows 桌面端。 / The project targets macOS and Windows desktop usage.
- 如果 Telegram 转换失败，优先检查 Token 和代理设置。 / If Telegram conversion fails, check the token and proxy settings first.
