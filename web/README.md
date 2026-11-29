# 翁叔表情包转 GIF · UncleWeng Stickers · ウェンおじスタンプ (`web/`)

基于 **Cloudflare Workers + Static Assets + Cloudflare D1** 与浏览器端本地转码实现的零服务器运维网页版。

## 线上环境信息

- **正式域名**：`https://stickers.koltgames.com`
- **默认地址**：`https://uncleweng-stickers.wenggx.workers.dev`
- **Cloudflare Worker 名称**：`uncleweng-stickers`
- **Cloudflare D1 数据库**：`uncleweng-stickers-db`（ID: `f3b648fc-5e1d-40b8-ac15-5daa5821926e`，表结构见 [migrations/0001_init.sql](./migrations/0001_init.sql)）

## 架构特点

- **浏览器本地完成全部转码**（零服务器 CPU 压力）：
  - Telegram `.tgs`：`pako` + `lottie-web` + Canvas + `gifenc`
  - Telegram `.webm` & X (Twitter) `.mp4`：单线程 `@ffmpeg/ffmpeg`（无需 `COOP`/`COEP` 响应头，100% 兼容 Google AdSense 与第三方支付弹窗）
  - LINE 动态 APNG：`JSZip` + `upng-js` + `gifenc`
  - Telegram `.webp`：浏览器 `ImageDecoder` / `createImageBitmap` + `gifenc`
- **Cloudflare Workers 边缘 API（[worker/index.ts](./worker/index.ts) + [server/api-handler.ts](./server/api-handler.ts)）**：
  - 严格域名白名单防 SSRF，服务端托管 `TELEGRAM_BOT_TOKEN`（支持 `TELEGRAM_BOT_TOKENS` 多 Token 轮询），访客免填 Token。
  - 已接入 Cloudflare D1 持久化每日免费额度（5 次/天）、兑换码激活 `/api/redeem`、用户 Pro 记录与支付 Webhook 骨架 `/api/webhook/pay`。

## 开启 Telegram 转换（只需 1 步）

为保护你的隐私，Telegram Bot Token 不写入仓库，请直接在 Cloudflare 控制台添加为加密 Secret：

1. 打开 [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → 点击 **`uncleweng-stickers`**
2. 进入 **Settings → Variables and Secrets → Add**
3. 类型选择 **Secret**，名称填写 `TELEGRAM_BOT_TOKEN`（如需多 Token 轮询可填 `TELEGRAM_BOT_TOKENS`，英文逗号分隔），值填入从 `@BotFather` 获取的 Token 并点 **Deploy / Save**。

*(X 和 LINE 无需任何 Token，部署完成即可直接使用。)*

## 本地开发与后续重新部署

```bash
cd web
npm install
npm run dev       # 本地预览 http://localhost:5173
npm test          # 运行单元测试
npm run build     # 编译前端静态资源
```

如需通过 Wrangler CLI 更新线上版本：

```bash
cd web
npx wrangler deploy
```

## 变现配置（Google AdSense & 支付）

- **Google AdSense**：在 `index.html` 取消注释 AdSense `<script>`，构建时传入 `VITE_ADSENSE_CLIENT` 与 `VITE_ADSENSE_SLOT`。
- **外部收款（爱发电 / 面包多 / Lemon Squeezy）**：构建时传入 `VITE_PAY_CHECKOUT_URL`；在 Worker Secrets 添加 `PAY_WEBHOOK_SECRET` 即可通过 `POST https://stickers.koltgames.com/api/webhook/pay` 自动签发兑换码并写入 D1 `redeem_codes` 表。
