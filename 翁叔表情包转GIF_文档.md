# 翁叔表情包转 GIF 工具

> 支持 Telegram、Line 表情包，一键批量导出为 GIF 动图的本地 Mac 工具。

---

## 目录

1. [工具简介](#工具简介)
2. [项目结构](#项目结构)
3. [环境依赖](#环境依赖)
4. [安装步骤](#安装步骤)
5. [使用方法](#使用方法)
6. [核心原理](#核心原理)
7. [代码说明](#代码说明)
8. [常见问题](#常见问题)
9. [升级维护](#升级维护)
10. [平台扩展说明](#平台扩展说明)

---

## 工具简介

本工具运行在 Mac 本地，输入表情包链接后，自动下载并转换为 GIF 动图，输出到本地文件夹。界面自动识别链接平台，支持代理端口自定义配置。

### 支持平台

| 平台 | 链接格式 | 表情格式 | 转换方式 |
|---|---|---|---|
| Telegram | `https://t.me/addstickers/PackName` | `.tgs` / `.webm` / `.webp` | 见下方核心原理 |
| Line | `https://store.line.me/stickershop/product/12345678/zh-Hant` | `.apng`（动态）| ffmpeg palette 两遍法 |

### 界面功能

- 自动识别链接平台（Telegram / Line），实时显示平台标签
- 点击输入框自动清除占位文字，支持 Command+V 粘贴
- 代理端口可手动填写（默认 1082）
- 实时日志显示转换进度，成功绿色、失败红色
- 一键打开输出文件夹
- 底部状态栏显示当前状态

---

## 项目结构

```
~/sticker2gif/
├── sticker2gif.py     # Telegram 转换核心逻辑
├── line2gif.py        # Line 转换核心逻辑
├── app.py             # 可视化界面
├── 启动.command       # 双击启动脚本
└── output/            # GIF 输出目录（自动创建）
    ├── PackName/      # Telegram 表情包（以包名命名）
    │   ├── 001.gif
    │   └── ...
    └── line_12345678/ # Line 表情包（以 line_ 前缀 + ID 命名）
        ├── 001.gif
        └── ...
```

---

## 环境依赖

### 系统要求

- macOS 11（Big Sur）及以上
- Apple Silicon（M1/M2/M3/M4）或 Intel 芯片均支持
- 访问 Telegram API 需要代理；Line CDN 国内可直连

### 依赖软件

| 软件 | 用途 | 安装方式 |
|---|---|---|
| Homebrew | Mac 软件包管理器 | 见安装步骤 |
| Python 3.12+ | 运行主程序 | `brew install python` |
| ffmpeg | 视频/动图转 GIF | `brew install ffmpeg` |
| requests | 网络请求 | `pip3 install requests` |
| Pillow | 图像处理 | `pip3 install Pillow` |
| playwright | 浏览器渲染 .tgs | `pip3 install playwright` |
| Chromium | playwright 浏览器内核 | `playwright install chromium` |
| lottie / tgs | .tgs 格式解析辅助 | `pip3 install lottie tgs` |

### 代理要求

- **Telegram**：API 在中国大陆无法直连，需要本地代理（Shadowrocket、ClashX 等）
- **Line**：CDN 国内可直连，无需代理

工具界面中可手动填写代理端口，默认为 `1082`。

---

## 安装步骤

以下步骤适用于全新 Mac 环境，已安装的步骤可跳过。

### 第一步：安装 Homebrew

打开终端（Command + 空格，输入 terminal），运行：

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

安装完成后配置环境变量（M 系列芯片）：

```bash
echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> ~/.zprofile
eval "$(/opt/homebrew/bin/brew shellenv)"
```

### 第二步：安装 Python 和 ffmpeg

```bash
brew install python ffmpeg
```

### 第三步：安装 Python 依赖库

```bash
pip3 install requests Pillow lottie tgs playwright
playwright install chromium
```

### 第四步：获取 Telegram Bot Token

1. 打开 Telegram，搜索 `@BotFather`（认准蓝色认证勾）
2. 发送 `/newbot`，按提示输入 Bot 名称和用户名（用户名必须以 `bot` 结尾）
3. 创建成功后复制返回的 Token，格式如：`7123456789:AAFxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`

### 第五步：配置项目文件

创建项目文件夹：

```bash
mkdir ~/sticker2gif
```

将 `sticker2gif.py`、`line2gif.py`、`app.py` 放入 `~/sticker2gif/`，并将 `sticker2gif.py` 第三行的 Token 替换为你自己的：

```python
BOT_TOKEN = "你的Token"
```

### 第六步：创建启动脚本

```bash
cat > ~/sticker2gif/启动.command << 'EOF'
#!/bin/bash
cd ~/sticker2gif
python3 app.py
EOF

chmod +x ~/sticker2gif/启动.command
```

---

## 使用方法

### 日常启动

在 Finder 中打开 `~/sticker2gif/` 文件夹，双击 `启动.command` 即可。

首次运行如提示"无法打开，因为无法验证开发者"：右键点击 → 选择打开 → 弹窗中点击打开。之后可直接双击。

### 获取表情包链接

**Telegram：** 在 Telegram 中打开任意表情包，点击表情包名称，链接格式为：
```
https://t.me/addstickers/PackName
```

**Line：** 在 Line Store 打开表情包页面，复制浏览器地址栏链接，格式为：
```
https://store.line.me/stickershop/product/12345678/zh-Hant
```

注意：Line 表情包只有动态类型（hasAnimation: true）才会转换，静态包会提示跳过。

### 转换流程

1. 双击 `启动.command` 打开工具窗口
2. 在输入框中粘贴表情包链接（点击输入框自动清空占位文字）
3. 界面自动识别平台并显示标签（📱 Telegram / 💬 Line）
4. 如需 Telegram，填写代理端口（默认 1082）
5. 点击"开始转换"按钮
6. 等待日志区显示进度，完成后点击"打开输出文件夹"

### 输出位置

```
~/sticker2gif/output/PackName/        # Telegram
~/sticker2gif/output/line_12345678/   # Line
```

---

## 核心原理

### Telegram 转换流程

```
输入链接
  ↓
解析 PackName（正则提取）
  ↓
getStickerSet API → 获取所有贴纸 file_id 和格式信息
  ↓
getFile API → 获取下载路径
  ↓
下载原始文件（.tgs / .webm / .webp）
  ↓
按格式转换为 GIF → 删除中间文件
```

### Line 转换流程

```
输入链接
  ↓
解析 Product ID（正则提取）
  ↓
读取 productInfo.meta → 判断是否有动态贴纸
  ↓
下载 stickerpack@2x.zip
  ↓
解压 → 找 animation@2x 文件夹
  ↓
APNG → GIF（ffmpeg palette 两遍法）→ 删除中间文件
```

### Telegram 各格式转换原理

**.tgs（Lottie 矢量动画）**

`.tgs` 是 gzip 压缩的 Lottie JSON 动画文件。由于 Apple Silicon 上没有稳定的 Python Lottie 渲染库，采用 Playwright 方案：

1. 解压 `.tgs` 得到 Lottie JSON
2. 生成包含 lottie-web 的 HTML 页面
3. Playwright 控制 Chromium 加载页面
4. 逐帧调用 `goToAndStop()` 截图
5. Pillow 按原始帧率合成 GIF

帧率处理：原始帧率超过 30fps 时，自动间隔取帧（GIF 格式最小帧间隔 10ms，60fps 在多数播放器无法准确还原）。

**.webm（VP9 视频带透明通道）**

ffmpeg palette 两遍法：先生成针对画面内容优化的调色板，再用调色板合成 GIF，输出宽度 512px。

**.webp（静态贴纸）**

Pillow 直接转换为单帧 GIF。

### Line APNG 转换原理

Line 动态贴纸是标准 APNG 格式（Animation PNG），ffmpeg 原生支持读取，同样使用 palette 两遍法合成高质量 GIF，输出宽度 320px（匹配 Line 贴纸原始尺寸）。

---

## 代码说明

### sticker2gif.py（Telegram）

| 函数 | 说明 |
|---|---|
| `download_file()` | 下载单个贴纸，失败自动重试最多 10 次，间隔 2 秒 |
| `ffmpeg_frames_to_gif()` | PNG 序列 → 高质量 GIF，palette 两遍法 |
| `webm_to_gif()` | .webm 视频 → 拆帧 → GIF |
| `tgs_to_gif()` | .tgs → Playwright 浏览器逐帧截图 → GIF |
| `webp_to_gif()` | 静态 .webp → 单帧 GIF |
| `run(url)` | 主流程，解析链接、遍历贴纸、调用对应转换函数 |

### line2gif.py（Line）

| 函数 | 说明 |
|---|---|
| `get_pack_id()` | 正则提取链接中的 Product ID |
| `get_metadata()` | 读取 productInfo.meta，判断是否有动态贴纸 |
| `download_zip()` | 下载 stickerpack@2x.zip |
| `apng_to_gif()` | APNG → 高质量 GIF，palette 两遍法 |
| `run(url)` | 主流程，解压 ZIP，遍历 animation@2x 文件夹转换 |

### app.py（界面）

基于 Python 内置 tkinter 构建，苹果风格浅色 UI。

| 组件 | 说明 |
|---|---|
| Canvas 渐变 Header | 逐行绘制模拟渐变，显示工具名称和副标题 |
| Entry 输入框 | 点击自动清空占位文字，KeyRelease 实时检测平台 |
| 平台识别标签 | 实时显示 📱 Telegram / 💬 Line / ❓ 未知平台 |
| 代理端口输入框 | 默认 1082，可手动修改，转换前动态设置环境变量 |
| 开始转换按钮 | 转换期间禁用防止重复触发，子线程运行不阻塞界面 |
| ScrolledText 日志区 | 实时捕获 stdout，成功绿色、失败红色、信息蓝色 |
| Canvas 渐变 Footer | 显示当前状态（就绪 / 转换中 / 完成 / 失败） |
| 打开输出文件夹按钮 | 调用系统 open 命令打开 Finder |

平台自动识别逻辑：
- URL 包含 `t.me` 或 `telegram` → Telegram，调用 `sticker2gif.run()`
- URL 包含 `line.me` 或 `store.line` → Line，调用 `line2gif.run()`

---

## 常见问题

**问：Telegram 下载失败，提示 SSLError 或连接超时**

代理未生效。确认代理工具正在运行，检查界面中填写的端口号是否正确。

**问：Line 提示"这个表情包没有动态贴纸"**

该表情包是纯静态类型，没有动态版本。在 Line Store 页面上，动态表情包一般有播放按钮标识。

**问：.tgs 格式的 GIF 播放速度不对**

检查 `sticker2gif.py` 中 `tgs_to_gif` 函数里 `target_fps = min(fps, 30)` 这行，确保上限设为 30。

**问：提示"无法打开，因为无法验证开发者"**

右键点击 `启动.command` → 打开 → 弹窗中点击打开，之后即可直接双击。

**问：生成的 GIF 背景是黑色**

Telegram 贴纸本身是透明背景，GIF 格式对透明度支持有限，深色背景下显示为黑色属正常现象。Line 贴纸转换时已默认合成白色背景。

**问：转换速度慢**

`.tgs` 格式需要启动 Chromium 逐帧截图，每个文件数秒，属正常情况。`.webm` 和 APNG 速度较快。

---

## 升级维护

### 修改代理端口

在工具界面的"代理端口"输入框直接修改即可，每次转换前会自动应用。

如需修改默认值，打开 `app.py`，找到：

```python
self.port_entry.insert(0, "1082")
```

将 `1082` 改为默认端口号。

### 修改 Bot Token

打开 `sticker2gif.py`，修改第三行：

```python
BOT_TOKEN = "替换为新Token"
```

### 修改 GIF 输出尺寸

**Telegram（.webm / .tgs）：** 打开 `sticker2gif.py`，找到 `ffmpeg_frames_to_gif` 函数，修改 `scale=512`：

```python
"-vf", f"fps={fps},scale=512:-1:flags=lanczos,palettegen=stats_mode=diff",
```

**Line（APNG）：** 打开 `line2gif.py`，找到 `apng_to_gif` 函数，修改 `scale=320`：

```python
"-vf", "fps=30,scale=320:-1:flags=lanczos,palettegen=stats_mode=diff",
```

`scale=宽度`，高度自动等比缩放。改为 `-1:-1` 保持原始尺寸。

### 修改下载重试次数（Telegram）

打开 `sticker2gif.py`，找到 `download_file` 函数：

```python
for attempt in range(10):   # 修改重试次数
    ...
    if attempt < 9:         # 同步修改为 range 数字减 1
```

### 更新 Python 依赖

```bash
pip3 install --upgrade requests Pillow playwright lottie tgs
playwright install chromium
```

### 更新 ffmpeg

```bash
brew upgrade ffmpeg
```

---

## 平台扩展说明

### 已支持

| 平台 | 状态 | 备注 |
|---|---|---|
| Telegram | ✅ 支持 | 需要 Bot Token 和代理 |
| Line | ✅ 支持 | 仅动态表情包，无需代理 |

### 暂不支持

| 平台 | 原因 |
|---|---|
| Kakao | 动态表情文件经私有加密，需调用 Android 原生库解密，无简单实现方案 |

### 未来可扩展

| 平台 | 难度 | 备注 |
|---|---|---|
| WhatsApp | 低 | 表情包为 `.webp` 格式，有公开 API |
| Discord | 低 | 表情包为标准 GIF/PNG，可直接下载 |

新增平台时，参照 `line2gif.py` 的结构新建对应脚本，并在 `app.py` 的 `_detect_platform` 和 `run` 函数中增加对应的 URL 识别和调用逻辑即可。

---

*文档版本：2.0 | 适用平台：macOS Apple Silicon | 支持平台：Telegram、Line*
