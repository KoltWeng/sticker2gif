export type Locale = "zh" | "en" | "ja";

export const LOCALE_LABELS: Record<Locale, string> = {
  zh: "中文",
  en: "EN",
  ja: "日本語",
};

export interface Translations {
  htmlLang: string;
  pageTitle: string;
  brandName: string;
  brandSubtitle: string;
  badgePro: string;
  badgeFree: (remaining: number, limit: number) => string;
  badgeFreePeriod: string;
  freeNoticeTitle: string;
  freeNoticeMessage: string;
  freeNoticeSub: string;
  freeNoticeOk: string;
  btnManagePro: string;
  btnUpgradePro: string;
  btnSignIn: string;
  btnSignOut: string;
  authModalTitle: string;
  authModalSubtitle: string;
  authDemoNotice: string;
  authEmailLabel: string;
  authEmailPlaceholder: string;
  authCodeLabel: string;
  authCodePlaceholder: string;
  authSendCode: string;
  authCodeSent: string;
  authSubmitEmail: string;
  authOrDivider: string;
  authContinueGoogle: string;
  authContinueGithub: string;
  authInvalidEmail: string;
  authProfileTitle: string;
  authPlanLabel: string;
  authSyncNote: string;
  wechatLoginTitle: string;
  wechatLoginSubtitle: string;
  wechatStep1: (mpName: string | null) => string;
  wechatStep2: string;
  wechatStep3: string;
  wechatCodeLabel: string;
  wechatCodePlaceholder: string;
  wechatSubmitBtn: string;
  wechatSubmittingBtn: string;
  wechatInvalidCode: string;
  wechatNotConfigured: string;
  wechatVerifiedChip: string;
  wechatSyncDesc: string;

  heroTitle: string;
  inputLabel: string;
  inputPlaceholder: string;
  inputExample: string;
  platformUnknown: string;
  btnStart: string;
  btnStop: string;
  presetOriginal: string;
  presetChat: string;
  localOnlyBadge: string;

  logTitle: string;
  logStopped: string;
  logResolving: string;
  logFfmpegLoading: string;
  logFfmpegReady: string;
  logXPost: (title: string) => string;
  logXNoGifWithSkipped: (skipped: string) => string;
  logXNoGif: string;
  logXQuotedHint: string;
  logXFound: (total: number, qualityLabel: string) => string;
  logXItemConverting: (idx: number, total: number) => string;
  logLinePack: (title: string) => string;
  logLineStaticOnly: string;
  logLineDownloadingZip: string;
  logLineNoAnimDir: string;
  logLineFound: (total: number, qualityLabel: string) => string;
  logTgPack: (packType: string, title: string, total: number, qualityLabel: string) => string;
  logTgItemProcessing: (idx: number, total: number, tag: string) => string;
  logDoneSummary: (succeeded: number, total: number) => string;
  logItemFailed: (msg: string) => string;
  qualityLabelOriginal: string;
  qualityLabelChat: string;
  skippedVideos: (n: number) => string;
  skippedPhotos: (n: number) => string;
  tgTypeEmoji: string;
  tgTypeSticker: string;
  tgTagTgs: string;
  tgTagWebm: string;
  tgTagWebp: string;

  adLabel: string;
  adPlaceholderText: string;
  adUpgradeLink: string;

  galleryCount: (count: number, title?: string) => string;
  btnZipping: string;
  btnDownloadZipPro: string;
  btnDownloadZipLocked: string;
  downloadSingleTitle: (name: string) => string;
  previewCloseLabel: string;
  btnSaveSingleGif: string;

  proModalTitleActive: string;
  proModalTitleUpgrade: string;
  proModalClose: string;
  planFreeTitle: string;
  planFreeBullets: (limit: number) => string[];
  planProTitle: string;
  planProBullets: string[];
  proExpiresAt: string;
  proExpiresForever: string;
  btnLogoutPro: string;
  btnBuyPro: string;
  checkoutPlaceholderTitle: string;
  checkoutPlaceholderDesc: string;
  redeemLabel: string;
  redeemPlaceholder: string;
  btnRedeem: string;
  redeemLoginRequiredTitle: string;
  redeemLoginRequiredDesc: string;
  btnSignInToRedeem: string;
  redeemBindAccount: (email: string) => string;
  demoCodePrefix: string;
  demoCodeFill: string;
  redeemSuccess: string;
  redeemFailedFallback: string;
  networkError: string;

  tabGuide: string;
  tabFaq: string;
  tabPrivacy: string;
  guideItems: Array<{ platform: "x" | "telegram" | "line"; title: string; body: string }>;
  faqItems: Array<{ q: string; a: string }>;
  privacyItems: Array<{ title: string; body: string }>;
  catQuotes: string[];

  footerText: string;
  footerLinkHome: string;
  footerLinkGuide: string;
  footerLinkPrivacy: string;
  footerLinkTerms: string;
  footerLinkContact: string;
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  zh: {
    htmlLang: "zh-CN",
    pageTitle: "翁叔表情包转 GIF · 在线导出 Telegram / LINE / X 动图",
    brandName: "翁叔表情包转 GIF",
    brandSubtitle: "支持 Telegram / LINE / X (Twitter) · 浏览器本地转换",
    badgePro: "Pro 会员 · 不限次数",
    badgeFree: (remaining, limit) => `免费版 · 今日剩余 ${remaining}/${limit} 次`,
    badgeFreePeriod: "限时免费 · 不限次数",
    freeNoticeTitle: "温馨提示",
    freeNoticeMessage: "现在是免费使用期间哦，感谢支持～",
    freeNoticeSub: "当前无需登录，已免费开放不限次数转换与一键打包下载 ZIP。",
    freeNoticeOk: "知道啦",
    btnManagePro: "会员管理",
    btnUpgradePro: "升级 Pro",
    btnSignIn: "登录",
    btnSignOut: "退出账号",
    authModalTitle: "登录账号",
    authModalSubtitle: "登录后可跨设备同步 Pro 会员状态与订单记录",
    authDemoNotice: "MVP 交互预览：当前为前端模拟登录，无需真实发信即可体验完整账号与会员绑定流程。",
    authEmailLabel: "邮箱地址",
    authEmailPlaceholder: "you@example.com",
    authCodeLabel: "6 位验证码",
    authCodePlaceholder: "输入任意 6 位数字体验（如 888888）",
    authSendCode: "发送验证码",
    authCodeSent: "已模拟发送（输入 888888 即可）",
    authSubmitEmail: "验证码登录",
    authOrDivider: "或使用第三方快捷登录",
    authContinueGoogle: "使用 Google 账号继续",
    authContinueGithub: "使用 GitHub 账号继续",
    authInvalidEmail: "请输入有效的邮箱地址",
    authProfileTitle: "当前已登录账号",
    authPlanLabel: "当前权益",
    authSyncNote: "正式上线后，该账号将与 Cloudflare D1 / 支付 Webhook 绑定，实现多端自动同步 Pro 权益。",
    wechatLoginTitle: "微信登录",
    wechatLoginSubtitle: "通过微信公众号获取一次性 6 位动态验证码，无需密码、保护隐私",
    wechatStep1: (mpName) =>
      mpName ? `微信扫码或搜索关注公众号「${mpName}」` : "微信扫码或搜索关注我们的官方公众号",
    wechatStep2: "在公众号对话框发送「登录」获取 6 位验证码（5 分钟有效）",
    wechatStep3: "将收到的 6 位数字验证码填入下方即可完成登录",
    wechatCodeLabel: "6 位微信动态验证码",
    wechatCodePlaceholder: "输入 6 位数字验证码",
    wechatSubmitBtn: "验证并登录",
    wechatSubmittingBtn: "验证中...",
    wechatInvalidCode: "请输入有效的 6 位数字验证码",
    wechatNotConfigured: "微信公众号服务端 Token 正在配置中，请稍后再试。",
    wechatVerifiedChip: "微信公众号已认证",
    wechatSyncDesc: "您的登录态与会员权益已安全保存在云端数据库，跨设备使用同一微信登录即可同步。",

    heroTitle: "粘贴链接，一键导出高清 GIF 动图",
    inputLabel: "表情包 / X 帖子链接",
    inputPlaceholder: "粘贴 Telegram、LINE 表情包或 X (Twitter) 帖子链接",
    inputExample: "x.com/user/status/123  ·  t.me/addstickers/PackName  ·  store.line.me/stickershop/product/123",
    platformUnknown: "❓ 未知平台",
    btnStart: "开始转换",
    btnStop: "停止",
    presetOriginal: "原画质（原尺寸与帧率）",
    presetChat: "微信优化（≤480px · 15fps）",
    localOnlyBadge: "浏览器本地转换 · 零配置即用",

    logTitle: "转换日志",
    logStopped: "⏹ 已手动停止转换",
    logResolving: "🔍 正在解析链接与媒体元数据...",
    logFfmpegLoading: "⚙️ 首次加载浏览器端 ffmpeg.wasm 引擎（仅加载一次）...",
    logFfmpegReady: "✓ ffmpeg.wasm 引擎加载完成",
    logXPost: (title) => `📦 X (Twitter) 帖子：${title}`,
    logXNoGifWithSkipped: (skipped) => `❌ 该帖子没有 GIF 动图（仅包含${skipped}，已跳过）`,
    logXNoGif: "❌ 该帖子不包含 GIF 动图",
    logXQuotedHint: "💡 检测到引用的原帖包含 GIF，请直接粘贴原帖链接进行导出。",
    logXFound: (total, q) => `🎭 找到 ${total} 个 GIF 动图（${q}），开始浏览器本地转换...`,
    logXItemConverting: (idx, total) => `[${idx}/${total}] 下载并转换 GIF...`,
    logLinePack: (title) => `📦 LINE 表情包：${title}`,
    logLineStaticOnly: "❌ 该 LINE 表情包不含动态贴纸（纯静态图已跳过）",
    logLineDownloadingZip: "📥 正在下载 LINE 动态素材包并在浏览器内解压...",
    logLineNoAnimDir: "❌ 素材包内未找到动态贴纸目录（animation@2x）",
    logLineFound: (total, q) => `🎭 找到 ${total} 个 LINE 动态贴纸（${q}）`,
    logTgPack: (packType, title, total, q) => `📦 Telegram ${packType}包：${title}（共 ${total} 个，${q}）`,
    logTgItemProcessing: (idx, total, tag) => `[${idx}/${total}] ${tag} 处理中...`,
    logDoneSummary: (ok, total) => `✅ 完成！已成功在本地生成 ${ok}/${total} 个 GIF`,
    logItemFailed: (msg) => `    → 失败：${msg}`,
    qualityLabelOriginal: "原尺寸与帧率",
    qualityLabelChat: "聊天压缩优化（≤480px · 15fps）",
    skippedVideos: (n) => `${n} 个普通视频`,
    skippedPhotos: (n) => `${n} 张静态图`,
    tgTypeEmoji: "Emoji",
    tgTypeSticker: "贴纸",
    tgTagTgs: "动态 TGS",
    tgTagWebm: "视频 WEBM",
    tgTagWebp: "静态 WEBP",

    adLabel: "主转换区下方广告位（Google AdSense 自适应横幅 / 公众号引流）",
    adPlaceholderText: "配置 VITE_ADSENSE_CLIENT 与 VITE_ADSENSE_SLOT 即可自动启用 Google AdSense（已采用单线程 ffmpeg.wasm，兼容所有广告脚本）。",
    adUpgradeLink: "升级 Pro 可免广告 →",

    galleryCount: (count, title) => `已导出 ${count} 个 GIF${title ? ` · ${title}` : ""}`,
    btnZipping: "打包中...",
    btnDownloadZipPro: "一键打包下载 ZIP",
    btnDownloadZipLocked: "一键打包 ZIP（Pro 专享）",
    downloadSingleTitle: (name) => `下载 ${name}`,
    previewCloseLabel: "关闭预览",
    btnSaveSingleGif: "保存这张 GIF",

    proModalTitleActive: "当前已是 Pro 会员",
    proModalTitleUpgrade: "升级 Pro / 输入兑换码",
    proModalClose: "关闭",
    planFreeTitle: "免费版",
    planFreeBullets: (limit) => [
      `每日 ${limit} 次转换`,
      "支持 Telegram / LINE / X",
      "单张点击下载 GIF",
      "含页面展示广告",
    ],
    planProTitle: "Pro 会员",
    planProBullets: [
      "不限次数高速转换",
      "一键打包下载整套 ZIP",
      "全站免广告纯净体验",
      "支持项目持续维护",
    ],
    proExpiresAt: "会员有效期至：",
    proExpiresForever: "长期有效",
    btnLogoutPro: "退出 Pro 会话（切换回免费版测试）",
    btnBuyPro: "前往购买 Pro 兑换码（微信 / 支付宝 / 银行卡）",
    checkoutPlaceholderTitle: "支付链接预留位：",
    checkoutPlaceholderDesc: "配置 VITE_PAY_CHECKOUT_URL（如爱发电 / 面包多 / Lemon Squeezy 商品页）即可显示一键购买按钮。付款后通过兑换码或 Webhook 自动激活。",
    redeemLabel: "已有兑换码（卡密）？立即激活：",
    redeemPlaceholder: "例如 WENG-PRO-2026",
    btnRedeem: "激活",
    redeemLoginRequiredTitle: "请先登录账号后再使用兑换码",
    redeemLoginRequiredDesc: "兑换码激活后将绑定至你的个人账号，避免清理缓存或更换设备导致付费权益丢失。",
    btnSignInToRedeem: "立即登录账号",
    redeemBindAccount: (email) => `激活后将绑定至账号：${email}`,
    demoCodePrefix: "开发模式体验码：",
    demoCodeFill: "一键填入",
    redeemSuccess: "已激活 Pro 会员！广告已隐藏，现可不限次数转换并一键打包 ZIP。",
    redeemFailedFallback: "激活失败",
    networkError: "网络错误",

    tabGuide: "使用指南",
    tabFaq: "常见问题 FAQ",
    tabPrivacy: "隐私与版权声明",
    guideItems: [
      {
        platform: "x",
        title: "X (Twitter) 帖子 GIF",
        body: "复制包含 GIF 动图的帖子链接（如 https://x.com/user/status/123...），粘贴后自动提取 GIF 并在浏览器转为高清循环 GIF，自动跳过普通视频和静态图。",
      },
      {
        platform: "telegram",
        title: "Telegram 贴纸 / Emoji",
        body: "支持 t.me/addstickers/xxx 与 t.me/addemoji/xxx，完整兼容 .tgs、.webm 和 .webp 三种格式，保留透明背景。",
      },
      {
        platform: "line",
        title: "LINE 动态表情包",
        body: "复制 LINE Store 链接（store.line.me/stickershop/product/xxx），自动提取动态 APNG 贴纸并保留原始帧时长，导出流畅 GIF。",
      },
    ],
    faqItems: [
      {
        q: "为什么转换过程全部在浏览器本地完成？",
        a: "转换算力由你的浏览器（Canvas + WebAssembly）承担，无需将成品上传到服务器保存，既保护隐私又保证高峰期不排队。",
      },
      {
        q: "发到微信提示「图片过大」怎么办？",
        a: "微信自定义表情通常限制体积在 1MB–5MB 以内。转换前将画质模式切换为「微信优化（≤480px · 15fps）」即可显著缩小 GIF 体积。",
      },
      {
        q: "为什么部分 X 帖子提示没有 GIF？",
        a: "本工具默认仅导出 X 原生 GIF（animated_gif），会自动跳过普通视频和静态图片；如果是引用推文里的 GIF，请直接复制原帖链接粘贴。",
      },
    ],
    privacyItems: [
      {
        title: "隐私政策",
        body: "本站边缘接口仅用于转发公开链接的元数据与原始媒体流，不会永久存储用户输入的链接或生成的 GIF 文件。兑换码会话仅使用 HttpOnly Cookie 记录会员有效期，不收集多余个人信息。",
      },
      {
        title: "版权与免责声明",
        body: "本网站仅提供个人学习与格式转换辅助工具，不托管、不分发任何第三方表情包版权内容。所有素材版权归原作者与对应平台所有，请勿用于商业用途或侵权传播。",
      },
    ],
    catQuotes: ["盯——", "快粘贴链接转 GIF", "别光摸我，干活！", "哼，本喵在看你"],

    footerText: "翁叔表情包转 GIF · UncleWeng Stickers（浏览器本地转换 · 零服务器转码）",
    footerLinkHome: "KoltGames 主站",
    footerLinkGuide: "详细教程",
    footerLinkPrivacy: "隐私政策",
    footerLinkTerms: "使用条款",
    footerLinkContact: "联系我们",
  },

  en: {
    htmlLang: "en",
    pageTitle: "UncleWeng Stickers — Export Telegram / LINE / X GIFs Online",
    brandName: "UncleWeng Stickers",
    brandSubtitle: "Telegram / LINE / X · Local In-Browser GIF",
    badgePro: "Pro · Unlimited",
    badgeFree: (remaining, limit) => `Free · ${remaining}/${limit} left today`,
    badgeFreePeriod: "Free Access · Unlimited",
    freeNoticeTitle: "Free Access Period",
    freeNoticeMessage: "We're currently in our free access period — thank you for your support!",
    freeNoticeSub: "No sign-in required right now. Enjoy unlimited conversions and one-click ZIP downloads.",
    freeNoticeOk: "Got it",
    btnManagePro: "Manage Pro",
    btnUpgradePro: "Upgrade Pro",
    btnSignIn: "Sign In",
    btnSignOut: "Sign Out",
    authModalTitle: "Sign in to UncleWeng Stickers",
    authModalSubtitle: "Sync your Pro membership and order history across devices",
    authDemoNotice: "MVP Interactive Preview: Client-side mock auth — test the full login & Pro state flow without real email delivery.",
    authEmailLabel: "Email address",
    authEmailPlaceholder: "you@example.com",
    authCodeLabel: "6-digit code",
    authCodePlaceholder: "Enter any 6 digits (e.g. 888888)",
    authSendCode: "Send Code",
    authCodeSent: "Simulated (use 888888)",
    authSubmitEmail: "Continue with Email",
    authOrDivider: "or continue with",
    authContinueGoogle: "Continue with Google",
    authContinueGithub: "Continue with GitHub",
    authInvalidEmail: "Please enter a valid email address",
    authProfileTitle: "Signed-in Account",
    authPlanLabel: "Current Plan",
    authSyncNote: "In production, this account binds to Cloudflare D1 & payment webhooks for cross-device Pro syncing.",
    wechatLoginTitle: "WeChat Sign In",
    wechatLoginSubtitle: "Get a one-time 6-digit login code from our WeChat Official Account — no password required",
    wechatStep1: (mpName) =>
      mpName ? `Follow WeChat Official Account "${mpName}"` : "Scan or follow our WeChat Official Account",
    wechatStep2: 'Send "登录" (or "login") in chat to receive a 6-digit code (valid 5 min)',
    wechatStep3: "Enter the 6-digit code below to sign in instantly",
    wechatCodeLabel: "6-digit WeChat code",
    wechatCodePlaceholder: "Enter 6-digit numeric code",
    wechatSubmitBtn: "Verify & Sign In",
    wechatSubmittingBtn: "Verifying...",
    wechatInvalidCode: "Please enter a valid 6-digit numeric code",
    wechatNotConfigured: "WeChat Official Account verification is being configured. Please try again shortly.",
    wechatVerifiedChip: "WECHAT VERIFIED",
    wechatSyncDesc: "Your account and membership status are synced securely in Cloudflare D1 across devices.",

    heroTitle: "Paste a link to export crisp GIFs in seconds",
    inputLabel: "Sticker Pack or X Post URL",
    inputPlaceholder: "Paste a Telegram, LINE sticker pack, or X (Twitter) post URL",
    inputExample: "x.com/user/status/123  ·  t.me/addstickers/PackName  ·  store.line.me/stickershop/product/123",
    platformUnknown: "❓ Unknown platform",
    btnStart: "Convert",
    btnStop: "Stop",
    presetOriginal: "Original (Source Size & FPS)",
    presetChat: "Chat Optimized (≤480px · 15fps)",
    localOnlyBadge: "In-browser · Zero config",

    logTitle: "Conversion Log",
    logStopped: "⏹ Conversion stopped by user",
    logResolving: "🔍 Resolving link and media metadata...",
    logFfmpegLoading: "⚙️ Loading browser ffmpeg.wasm engine (first run only)...",
    logFfmpegReady: "✓ ffmpeg.wasm engine ready",
    logXPost: (title) => `📦 X (Twitter) Post: ${title}`,
    logXNoGifWithSkipped: (skipped) => `❌ No GIF found in this post (skipped ${skipped})`,
    logXNoGif: "❌ No GIF attachment found in this post",
    logXQuotedHint: "💡 The quoted post contains a GIF — paste the quoted post URL directly to export it.",
    logXFound: (total, q) => `🎭 Found ${total} GIF(s) (${q}), converting locally in browser...`,
    logXItemConverting: (idx, total) => `[${idx}/${total}] Downloading & converting GIF...`,
    logLinePack: (title) => `📦 LINE Pack: ${title}`,
    logLineStaticOnly: "❌ This LINE pack has no animated stickers (static packs are skipped)",
    logLineDownloadingZip: "📥 Downloading LINE sticker pack and extracting in browser...",
    logLineNoAnimDir: "❌ Animated sticker folder (animation@2x) not found in ZIP",
    logLineFound: (total, q) => `🎭 Found ${total} animated LINE sticker(s) (${q})`,
    logTgPack: (packType, title, total, q) => `📦 Telegram ${packType} Pack: ${title} (${total} items, ${q})`,
    logTgItemProcessing: (idx, total, tag) => `[${idx}/${total}] Processing ${tag}...`,
    logDoneSummary: (ok, total) => `✅ Done! Exported ${ok}/${total} GIF(s) locally`,
    logItemFailed: (msg) => `    → Failed: ${msg}`,
    qualityLabelOriginal: "original resolution & FPS",
    qualityLabelChat: "chat optimized (≤480px · 15fps)",
    skippedVideos: (n) => `${n} video(s)`,
    skippedPhotos: (n) => `${n} photo(s)`,
    tgTypeEmoji: "Emoji",
    tgTypeSticker: "Sticker",
    tgTagTgs: "Animated TGS",
    tgTagWebm: "Video WEBM",
    tgTagWebp: "Static WEBP",

    adLabel: "Ad Slot (Google AdSense Responsive Banner)",
    adPlaceholderText: "Set VITE_ADSENSE_CLIENT and VITE_ADSENSE_SLOT to enable Google AdSense (uses single-threaded ffmpeg.wasm for full ad script compatibility).",
    adUpgradeLink: "Go Pro to remove ads →",

    galleryCount: (count, title) => `${count} GIF(s) Ready${title ? ` · ${title}` : ""}`,
    btnZipping: "Packing ZIP...",
    btnDownloadZipPro: "Download All as ZIP",
    btnDownloadZipLocked: "Download ZIP (Pro)",
    downloadSingleTitle: (name) => `Download ${name}`,
    previewCloseLabel: "Close preview",
    btnSaveSingleGif: "Save this GIF",

    proModalTitleActive: "You are on Pro",
    proModalTitleUpgrade: "Upgrade to Pro / Redeem Code",
    proModalClose: "Close",
    planFreeTitle: "Free",
    planFreeBullets: (limit) => [
      `${limit} conversions per day`,
      "Telegram / LINE / X support",
      "Single GIF download",
      "Includes display ads",
    ],
    planProTitle: "Pro",
    planProBullets: [
      "Unlimited conversions",
      "One-click ZIP pack export",
      "100% ad-free experience",
      "Support ongoing development",
    ],
    proExpiresAt: "Valid until: ",
    proExpiresForever: "Lifetime",
    btnLogoutPro: "Sign out of Pro (switch back to Free)",
    btnBuyPro: "Get a Pro Redeem Code (Card / Alipay / WeChat)",
    checkoutPlaceholderTitle: "Checkout URL Slot: ",
    checkoutPlaceholderDesc: "Set VITE_PAY_CHECKOUT_URL (Lemon Squeezy, Paddle, Afdian, etc.) to show your purchase button. Codes activate via form or webhook.",
    redeemLabel: "Have a redeem code? Activate now:",
    redeemPlaceholder: "e.g. WENG-PRO-2026",
    btnRedeem: "Activate",
    redeemLoginRequiredTitle: "Sign in required before redeeming",
    redeemLoginRequiredDesc: "Your Pro membership will be bound to your account so it stays synced across devices and never gets lost.",
    btnSignInToRedeem: "Sign In to Redeem",
    redeemBindAccount: (email) => `Will bind Pro membership to: ${email}`,
    demoCodePrefix: "Dev demo code: ",
    demoCodeFill: "Auto-fill",
    redeemSuccess: "Pro activated! Ads are hidden, and unlimited conversions + ZIP export are unlocked.",
    redeemFailedFallback: "Activation failed",
    networkError: "Network error",

    tabGuide: "User Guide",
    tabFaq: "FAQ",
    tabPrivacy: "Privacy & Copyright",
    guideItems: [
      {
        platform: "x",
        title: "X (Twitter) Post GIFs",
        body: "Paste any post URL containing a GIF (e.g. https://x.com/user/status/123...). Extracts animated_gif attachments at original resolution and FPS while skipping regular videos and photos.",
      },
      {
        platform: "telegram",
        title: "Telegram Stickers & Emoji",
        body: "Supports t.me/addstickers/xxx and t.me/addemoji/xxx across .tgs, .webm, and .webp formats with transparent backgrounds preserved.",
      },
      {
        platform: "line",
        title: "LINE Animated Stickers",
        body: "Paste a LINE Store URL (store.line.me/stickershop/product/xxx) to extract animated APNG stickers with original frame timings preserved.",
      },
    ],
    faqItems: [
      {
        q: "Why does conversion run directly in my browser?",
        a: "Rendering and encoding happen locally via Canvas and WebAssembly on your device — faster privacy, no queues, and no converted files stored on servers.",
      },
      {
        q: "What if the exported GIF is too large for chat apps?",
        a: "Switch to 'Chat Optimized (≤480px · 15fps)' before converting to keep GIF sizes compact for WeChat, Discord, or Slack.",
      },
      {
        q: "Why did an X post report no GIF found?",
        a: "Only native X animated_gif attachments are exported; regular videos and static photos are skipped. If the GIF is inside a quoted post, paste the original quoted post URL directly.",
      },
    ],
    privacyItems: [
      {
        title: "Privacy Policy",
        body: "Our edge proxy only forwards public metadata and raw media streams to your browser and never stores your links or generated GIFs permanently. Pro sessions use an HttpOnly cookie only.",
      },
      {
        title: "Copyright & Disclaimer",
        body: "UncleWeng Stickers is a format-conversion utility for personal use. We do not host or distribute third-party sticker assets. All copyrights belong to their respective creators and platforms.",
      },
    ],
    catQuotes: ["*stares intensely*", "Paste a link already.", "No petting, convert GIFs.", "Watching your cursor..."],

    footerText: "UncleWeng Stickers · Browser-Local GIF Converter (Zero Server Transcoding)",
    footerLinkHome: "KoltGames Home",
    footerLinkGuide: "Full Guide",
    footerLinkPrivacy: "Privacy Policy",
    footerLinkTerms: "Terms of Service",
    footerLinkContact: "Contact",
  },

  ja: {
    htmlLang: "ja",
    pageTitle: "ウェンおじスタンプ — Telegram / LINE / X のGIFをオンライン変換",
    brandName: "ウェンおじスタンプ",
    brandSubtitle: "Telegram / LINE / X 対応 · ブラウザ内ローカル変換",
    badgePro: "Pro 会員 · 無制限",
    badgeFree: (remaining, limit) => `無料版 · 本日残り ${remaining}/${limit} 回`,
    badgeFreePeriod: "期間限定無料 · 無制限",
    freeNoticeTitle: "お知らせ",
    freeNoticeMessage: "現在は無料開放期間中です。いつも応援ありがとうございます〜",
    freeNoticeSub: "ログイン不要で、回数無制限の変換とZIP一括ダウンロードをすべて無料でご利用いただけます。",
    freeNoticeOk: "わかりました",
    btnManagePro: "Pro 管理",
    btnUpgradePro: "Pro に昇格",
    btnSignIn: "ログイン",
    btnSignOut: "ログアウト",
    authModalTitle: "アカウントにログイン",
    authModalSubtitle: "Pro 会員ステータスや購入履歴を複数デバイスで同期できます",
    authDemoNotice: "MVP プレビュー：現在はフロントエンドの模擬ログインです。メール送信なしでログインと会員連携の導線を体験できます。",
    authEmailLabel: "メールアドレス",
    authEmailPlaceholder: "you@example.com",
    authCodeLabel: "6桁の確認コード",
    authCodePlaceholder: "任意の6桁を入力（例：888888）",
    authSendCode: "コード送信",
    authCodeSent: "送信済み（888888で体験可）",
    authSubmitEmail: "メールでログイン",
    authOrDivider: "または外部アカウントで続行",
    authContinueGoogle: "Google で続行",
    authContinueGithub: "GitHub で続行",
    authInvalidEmail: "有効なメールアドレスを入力してください",
    authProfileTitle: "ログイン中のアカウント",
    authPlanLabel: "現在のプラン",
    authSyncNote: "本番公開時は Cloudflare D1 と決済 Webhook に連携し、端末間で Pro 権限を自動同期します。",
    wechatLoginTitle: "WeChat ログイン",
    wechatLoginSubtitle: "WeChat 公式アカウントから6桁のワンタイム認証コードを取得して安全にログインできます",
    wechatStep1: (mpName) =>
      mpName ? `WeChat 公式アカウント「${mpName}」をフォロー` : "WeChat 公式アカウントをスキャンまたはフォロー",
    wechatStep2: "トーク画面で「登录」または「login」と送信し、6桁コードを取得（5分間有効）",
    wechatStep3: "届いた6桁の数字を以下に入力してログイン完了",
    wechatCodeLabel: "6桁の WeChat 認証コード",
    wechatCodePlaceholder: "6桁の数字を入力",
    wechatSubmitBtn: "認証してログイン",
    wechatSubmittingBtn: "認証中...",
    wechatInvalidCode: "有効な6桁の数字を入力してください",
    wechatNotConfigured: "WeChat 公式アカウント連携を準備中です。しばらくしてからお試しください。",
    wechatVerifiedChip: "WECHAT 認証済み",
    wechatSyncDesc: "アカウントと会員ステータスは Cloudflare D1 に安全に同期され、複数端末で利用できます。",

    heroTitle: "URLを貼るだけで高画質GIFを一括書き出し",
    inputLabel: "スタンプ / X 投稿リンク",
    inputPlaceholder: "Telegram・LINE スタンプ、または X (Twitter) 投稿の URL を貼り付け",
    inputExample: "x.com/user/status/123  ·  t.me/addstickers/PackName  ·  store.line.me/stickershop/product/123",
    platformUnknown: "❓ 未対応のURL",
    btnStart: "GIFに変換",
    btnStop: "停止",
    presetOriginal: "オリジナル画質（元のサイズ・FPS）",
    presetChat: "チャット最適化（≤480px・15fps）",
    localOnlyBadge: "ブラウザ完結 · 設定不要",

    logTitle: "変換ログ",
    logStopped: "⏹ 変換を中止しました",
    logResolving: "🔍 リンクとメディア情報を取得中...",
    logFfmpegLoading: "⚙️ ブラウザ内 ffmpeg.wasm を初回読み込み中（最初のみ）...",
    logFfmpegReady: "✓ ffmpeg.wasm の準備が完了しました",
    logXPost: (title) => `📦 X (Twitter) 投稿：${title}`,
    logXNoGifWithSkipped: (skipped) => `❌ この投稿にGIFはありません（${skipped}をスキップ）`,
    logXNoGif: "❌ この投稿にGIFアニメーションは含まれていません",
    logXQuotedHint: "💡 引用元の投稿にGIFが含まれています。引用元ポストのURLを直接貼り付けてください。",
    logXFound: (total, q) => `🎭 ${total} 件のGIFを検出（${q}）、ブラウザ内で変換を開始...`,
    logXItemConverting: (idx, total) => `[${idx}/${total}] GIFをダウンロード・変換中...`,
    logLinePack: (title) => `📦 LINE スタンプ：${title}`,
    logLineStaticOnly: "❌ このLINEスタンプは静止画のみのためスキップしました",
    logLineDownloadingZip: "📥 LINEアニメーション素材をダウンロードして展開中...",
    logLineNoAnimDir: "❌ ZIP内にアニメーションフォルダ（animation@2x）が見つかりません",
    logLineFound: (total, q) => `🎭 ${total} 件の動くLINEスタンプを検出（${q}）`,
    logTgPack: (packType, title, total, q) => `📦 Telegram ${packType}：${title}（全 ${total} 件・${q}）`,
    logTgItemProcessing: (idx, total, tag) => `[${idx}/${total}] ${tag} を処理中...`,
    logDoneSummary: (ok, total) => `✅ 完了！${ok}/${total} 件のGIFをローカル生成しました`,
    logItemFailed: (msg) => `    → 失敗：${msg}`,
    qualityLabelOriginal: "元の解像度とFPSを維持",
    qualityLabelChat: "チャット向け軽量化（≤480px・15fps）",
    skippedVideos: (n) => `通常動画 ${n} 件`,
    skippedPhotos: (n) => `静止画 ${n} 枚`,
    tgTypeEmoji: "絵文字パック",
    tgTypeSticker: "スタンプパック",
    tgTagTgs: "アニメ TGS",
    tgTagWebm: "動画 WEBM",
    tgTagWebp: "静止 WEBP",

    adLabel: "広告枠（Google AdSense レスポンシブバナー）",
    adPlaceholderText: "VITE_ADSENSE_CLIENT と VITE_ADSENSE_SLOT を設定すると Google AdSense が自動表示されます（シングルスレッド ffmpeg.wasm 採用で広告スクリプトと完全互換）。",
    adUpgradeLink: "Proで広告を非表示 →",

    galleryCount: (count, title) => `${count} 件のGIFを書き出しました${title ? ` · ${title}` : ""}`,
    btnZipping: "ZIP作成中...",
    btnDownloadZipPro: "ZIPで一括ダウンロード",
    btnDownloadZipLocked: "ZIP一括保存（Pro限定）",
    downloadSingleTitle: (name) => `${name} を保存`,
    previewCloseLabel: "プレビューを閉じる",
    btnSaveSingleGif: "このGIFを保存",

    proModalTitleActive: "Pro 会員が有効です",
    proModalTitleUpgrade: "Pro へアップグレード / コード入力",
    proModalClose: "閉じる",
    planFreeTitle: "無料版",
    planFreeBullets: (limit) => [
      `1日 ${limit} 回まで変換可能`,
      "Telegram / LINE / X 対応",
      "GIFの個別ダウンロード",
      "広告表示あり",
    ],
    planProTitle: "Pro 会員",
    planProBullets: [
      "回数無制限で変換",
      "ワンクリックZIP一括保存",
      "広告なしの快適表示",
      "開発・保守のサポート",
    ],
    proExpiresAt: "有効期限：",
    proExpiresForever: "無期限",
    btnLogoutPro: "Proをログアウト（無料版に戻す）",
    btnBuyPro: "Pro 引き換えコードを購入（カード / 各種決済）",
    checkoutPlaceholderTitle: "決済リンク枠：",
    checkoutPlaceholderDesc: "VITE_PAY_CHECKOUT_URL（Lemon Squeezy / Paddle / Afdian等）を設定すると購入ボタンが表示されます。購入後はコードまたはWebhookで自動有効化されます。",
    redeemLabel: "引き換えコードをお持ちですか？",
    redeemPlaceholder: "例：WENG-PRO-2026",
    btnRedeem: "有効化",
    redeemLoginRequiredTitle: "コード利用にはログインが必要です",
    redeemLoginRequiredDesc: "引き換えコードはアカウントに紐づくため、キャッシュ削除や機種変更でも Pro 権限が失われません。",
    btnSignInToRedeem: "ログインしてコードを使う",
    redeemBindAccount: (email) => `連携先アカウント：${email}`,
    demoCodePrefix: "開発用テストコード：",
    demoCodeFill: "自動入力",
    redeemSuccess: "Pro 会員が有効になりました！広告が非表示になり、無制限変換とZIP一括保存が使えます。",
    redeemFailedFallback: "有効化に失敗しました",
    networkError: "通信エラーが発生しました",

    tabGuide: "使い方",
    tabFaq: "よくある質問",
    tabPrivacy: "プライバシーと著作権",
    guideItems: [
      {
        platform: "x",
        title: "X (Twitter) 投稿のGIF",
        body: "GIF付きの投稿URL（例：https://x.com/user/status/123...）を貼るだけで、元のサイズ・FPSを維持してGIFへ変換します（通常動画・静止画は自動スキップ）。",
      },
      {
        platform: "telegram",
        title: "Telegram スタンプ / 絵文字",
        body: "t.me/addstickers/xxx や t.me/addemoji/xxx に対応。.tgs・.webm・.webp のすべてを透過背景のままGIF化します。",
      },
      {
        platform: "line",
        title: "LINE 動くスタンプ",
        body: "LINE Store のURL（store.line.me/stickershop/product/xxx）からアニメーションAPNGを抽出し、元のフレーム間隔を保ってGIFに変換します。",
      },
    ],
    faqItems: [
      {
        q: "なぜブラウザ内で変換するのですか？",
        a: "CanvasとWebAssemblyを使ってお使いの端末内で完結するため、サーバーにファイルが残らずプライバシー面でも安全で、混雑時も待ち時間がありません。",
      },
      {
        q: "チャットアプリでファイルサイズ上限を超える場合は？",
        a: "変換前に「チャット最適化（≤480px・15fps）」を選択すると、画質を保ちながらGIF容量を大幅に抑えられます。",
      },
      {
        q: "Xの投稿でGIFが見つからないと表示される理由は？",
        a: "XのネイティブGIF（animated_gif）のみが対象となり、通常の動画や静止画はスキップされます。引用元のGIFを保存したい場合は引用元ポストのURLを直接貼り付けてください。",
      },
    ],
    privacyItems: [
      {
        title: "プライバシーポリシー",
        body: "当サイトのエッジプロキシは公開メタデータと元メディアの中継のみを行い、入力されたURLや生成GIFを永続保存しません。Pro認証にはHttpOnly Cookieのみを使用します。",
      },
      {
        title: "著作権と免責事項",
        body: "ウェンおじスタンプ（UncleWeng Stickers）は個人利用向けのフォーマット変換補助ツールであり、第三者のスタンプ素材をホスト・配布するものではありません。著作権は各制作者およびプラットフォームに帰属します。",
      },
    ],
    catQuotes: ["じーっ…", "早くURLを貼るにゃ", "撫でる前にGIF変換だにゃ", "カーソル見てるぞ…"],

    footerText: "ウェンおじスタンプ · UncleWeng Stickers（ブラウザ完結型GIF変換）",
    footerLinkHome: "KoltGames ホーム",
    footerLinkGuide: "使い方ガイド",
    footerLinkPrivacy: "プライバシーポリシー",
    footerLinkTerms: "利用規約",
    footerLinkContact: "お問い合わせ",
  },
};
