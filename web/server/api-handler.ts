export interface KVNamespaceLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete?(key: string): Promise<void>;
}

export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  run(): Promise<{ success: boolean }>;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
}

export interface ApiEnv {
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_BOT_TOKENS?: string;
  SESSION_SECRET?: string;
  PRO_REDEEM_CODES?: string;
  PAY_WEBHOOK_SECRET?: string;
  WECHAT_MP_TOKEN?: string;
  WECHAT_MP_NAME?: string;
  WECHAT_MP_QR_URL?: string;
  DEV_MODE?: string;
  WENG_KV?: KVNamespaceLike;
  DB?: D1DatabaseLike;
}

export interface AuthUser {
  email: string;
  name: string;
  provider: "wechat";
  avatarUrl?: string | null;
}

export interface AuthProviders {
  wechat: boolean;
  wechatMpName: string | null;
  wechatQrUrl: string | null;
}

let tgTokenCursor = 0;

export function pickTelegramBotToken(env: ApiEnv): string {
  const pool: string[] = [];
  if (env.TELEGRAM_BOT_TOKENS) {
    for (const raw of env.TELEGRAM_BOT_TOKENS.split(",")) {
      const clean = raw.trim();
      if (clean) pool.push(clean);
    }
  }
  const single = env.TELEGRAM_BOT_TOKEN?.trim();
  if (single && !pool.includes(single)) {
    pool.push(single);
  }
  if (pool.length === 0) return "";
  const token = pool[tgTokenCursor % pool.length];
  tgTokenCursor = (tgTokenCursor + 1) % pool.length;
  return token;
}

const DAILY_FREE_LIMIT = 5;
const FREE_PERIOD_OPEN = true;
const DEV_DEMO_CODE = "WENG-PRO-2026";
const DEFAULT_DEV_SECRET = "weng-emoji-local-dev-secret-change-in-prod";

const X_HOSTS = new Set([
  "x.com",
  "twitter.com",
  "fxtwitter.com",
  "vxtwitter.com",
  "fixupx.com",
  "t.co",
]);

const ALLOWED_MEDIA_HOSTS = new Set([
  "video.twimg.com",
  "pbs.twimg.com",
]);

const BROWSER_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
  Accept: "application/json, text/plain, */*",
  Referer: "https://x.com/",
};

// In-memory store for local dev / single-instance fallback when Cloudflare KV is not bound
const memoryStore = new Map<string, { value: string; expiresAt?: number }>();

function memGet(key: string): string | null {
  const entry = memoryStore.get(key);
  if (!entry) return null;
  if (entry.expiresAt && Date.now() > entry.expiresAt) {
    memoryStore.delete(key);
    return null;
  }
  return entry.value;
}

function memPut(key: string, value: string, ttlSeconds?: number): void {
  memoryStore.set(key, {
    value,
    expiresAt: ttlSeconds ? Date.now() + ttlSeconds * 1000 : undefined,
  });
}

async function kvGet(env: ApiEnv, key: string): Promise<string | null> {
  if (env.WENG_KV) return env.WENG_KV.get(key);
  return memGet(key);
}

async function kvPut(env: ApiEnv, key: string, value: string, ttlSeconds?: number): Promise<void> {
  if (env.WENG_KV) {
    await env.WENG_KV.put(key, value, ttlSeconds ? { expirationTtl: ttlSeconds } : undefined);
    return;
  }
  memPut(key, value, ttlSeconds);
}

function jsonResponse(data: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed && !trimmed.includes("://")) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

function hostMatches(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`);
}

export function detectPlatform(url: string): "telegram" | "line" | "x" | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  let host = "";
  try {
    host = new URL(normalizeUrl(trimmed)).hostname.toLowerCase();
  } catch {
    return null;
  }
  if (hostMatches(host, "t.me") || hostMatches(host, "telegram.me") || hostMatches(host, "telegram.org")) {
    return "telegram";
  }
  if (hostMatches(host, "line.me")) {
    return "line";
  }
  for (const domain of X_HOSTS) {
    if (hostMatches(host, domain)) return "x";
  }
  return null;
}

export function syndicationToken(tweetId: string): string {
  const num = (Number(tweetId) / 1e15) * Math.PI;
  return num.toString(36).replace(/(0+|\.)/g, "");
}

function parseCookies(cookieHeader: string | null): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) result[k] = decodeURIComponent(v);
  }
  return result;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

async function hmacSign(payload: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  return toBase64Url(new Uint8Array(sig));
}

interface SessionPayload {
  plan: "free" | "pro";
  exp: number;
  code?: string;
  user?: AuthUser;
}

async function createSessionToken(payload: SessionPayload, secret: string): Promise<string> {
  const body = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const sig = await hmacSign(body, secret);
  return `${body}.${sig}`;
}

async function verifySessionToken(token: string | undefined, secret: string): Promise<SessionPayload | null> {
  if (!token || !token.includes(".")) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = await hmacSign(body, secret);
  if (sig !== expected) return null;
  try {
    const decoded = JSON.parse(new TextDecoder().decode(fromBase64Url(body))) as SessionPayload;
    if (
      (decoded.plan !== "pro" && decoded.plan !== "free") ||
      typeof decoded.exp !== "number" ||
      Date.now() > decoded.exp
    ) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

async function hashHex(algorithm: "SHA-1" | "SHA-256", input: string): Promise<string> {
  const digest = await crypto.subtle.digest(algorithm, new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function randomSixDigitCode(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return String(100000 + (buf[0] % 900000));
}

function getAuthProviders(env: ApiEnv): AuthProviders {
  return {
    wechat: Boolean(env.WECHAT_MP_TOKEN?.trim()),
    wechatMpName: env.WECHAT_MP_NAME?.trim() || null,
    wechatQrUrl: env.WECHAT_MP_QR_URL?.trim() || null,
  };
}

function getClientKey(request: Request): string {
  const cfIp = request.headers.get("CF-Connecting-IP");
  const fwd = request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim();
  const ip = cfIp || fwd || "local";
  const today = new Date().toISOString().slice(0, 10);
  return `quota:${today}:${ip}`;
}

async function getUsedToday(request: Request, env: ApiEnv): Promise<number> {
  const key = getClientKey(request);
  if (env.DB) {
    try {
      const row = await env.DB.prepare("SELECT count FROM daily_quotas WHERE quota_key = ?")
        .bind(key)
        .first<{ count: number }>();
      const num = Number(row?.count ?? 0);
      return Number.isFinite(num) && num > 0 ? num : 0;
    } catch {
      // Fall through to KV/memory on transient error
    }
  }
  const val = await kvGet(env, key);
  const num = val ? Number.parseInt(val, 10) : 0;
  return Number.isFinite(num) && num > 0 ? num : 0;
}

async function incrementUsedToday(request: Request, env: ApiEnv): Promise<number> {
  const key = getClientKey(request);
  if (env.DB) {
    try {
      const now = Date.now();
      const row = await env.DB.prepare(
        "INSERT INTO daily_quotas (quota_key, count, updated_at) VALUES (?, 1, ?) ON CONFLICT(quota_key) DO UPDATE SET count = count + 1, updated_at = excluded.updated_at RETURNING count",
      )
        .bind(key, now)
        .first<{ count: number }>();
      if (row && typeof row.count === "number") return row.count;
    } catch {
      // Fall through
    }
  }
  const next = (await getUsedToday(request, env)) + 1;
  await kvPut(env, key, String(next), 60 * 60 * 36);
  return next;
}

function getSessionSecret(env: ApiEnv): string {
  return env.SESSION_SECRET?.trim() || DEFAULT_DEV_SECRET;
}

function getValidRedeemCodes(env: ApiEnv): Set<string> {
  const set = new Set<string>();
  const configured = env.PRO_REDEEM_CODES || "";
  for (const item of configured.split(",")) {
    const clean = item.trim().toUpperCase();
    if (clean) set.add(clean);
  }
  if (env.DEV_MODE === "1" || (!env.DB && set.size === 0)) {
    set.add(DEV_DEMO_CODE);
  }
  return set;
}

async function redeemCodeInStore(
  code: string,
  email: string | undefined,
  env: ApiEnv,
): Promise<{ valid: boolean; durationDays: number }> {
  const clean = code.trim().toUpperCase();
  if (!clean) return { valid: false, durationDays: 30 };

  if (env.DB) {
    const row = await env.DB.prepare(
      "SELECT code, status, duration_days FROM redeem_codes WHERE code = ? AND status = 'active'",
    )
      .bind(clean)
      .first<{ code: string; status: string; duration_days: number }>();
    if (row) {
      const durationDays = Number(row.duration_days) > 0 ? Number(row.duration_days) : 30;
      const now = Date.now();
      // Keep the built-in MVP demo code reusable; mark generated single-use codes as redeemed
      if (clean !== DEV_DEMO_CODE) {
        await env.DB.prepare(
          "UPDATE redeem_codes SET status = 'redeemed', redeemed_by_email = ?, redeemed_at = ? WHERE code = ?",
        )
          .bind(email || null, now, clean)
          .run();
      }
      if (email) {
        const exp = now + durationDays * 24 * 60 * 60 * 1000;
        await env.DB.prepare(
          "INSERT INTO users (email, plan, pro_expires_at, created_at, updated_at) VALUES (?, 'pro', ?, ?, ?) ON CONFLICT(email) DO UPDATE SET plan = 'pro', pro_expires_at = excluded.pro_expires_at, updated_at = excluded.updated_at",
        )
          .bind(email, exp, now, now)
          .run();
      }
      return { valid: true, durationDays };
    }
  }

  if (getValidRedeemCodes(env).has(clean)) {
    return { valid: true, durationDays: 30 };
  }
  const fromKv = await kvGet(env, `code:${clean}`);
  return { valid: fromKv === "active", durationDays: 30 };
}

function buildCookieHeader(name: string, value: string, maxAgeSeconds: number, isHttps: boolean): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps) parts.push("Secure");
  return parts.join("; ");
}

const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;

async function upsertUserAndResolveSession(
  user: AuthUser & { providerUid: string },
  currentSession: SessionPayload | null,
  env: ApiEnv,
): Promise<SessionPayload> {
  const now = Date.now();
  let plan: "free" | "pro" =
    currentSession?.plan === "pro" && currentSession.exp > now ? "pro" : "free";
  let exp = plan === "pro" && currentSession ? currentSession.exp : now + SESSION_TTL_SECONDS * 1000;

  if (env.DB) {
    try {
      await env.DB.prepare(
        "INSERT INTO users (email, name, provider, avatar_url, provider_uid, plan, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(email) DO UPDATE SET name = excluded.name, provider = excluded.provider, avatar_url = COALESCE(excluded.avatar_url, users.avatar_url), provider_uid = COALESCE(excluded.provider_uid, users.provider_uid), updated_at = excluded.updated_at",
      )
        .bind(user.email, user.name, user.provider, user.avatarUrl ?? null, user.providerUid, plan, now, now)
        .run();

      const row = await env.DB.prepare("SELECT plan, pro_expires_at FROM users WHERE email = ?")
        .bind(user.email)
        .first<{ plan?: string; pro_expires_at?: number | null }>();

      if (row?.plan === "pro" && (!row.pro_expires_at || Number(row.pro_expires_at) > now)) {
        plan = "pro";
        exp = row.pro_expires_at ? Number(row.pro_expires_at) : now + 365 * 24 * 60 * 60 * 1000;
      } else if (plan === "pro") {
        await env.DB.prepare("UPDATE users SET plan = 'pro', pro_expires_at = ?, updated_at = ? WHERE email = ?")
          .bind(exp, now, user.email)
          .run();
      }
    } catch {
      // Proceed with signed cookie session even if D1 has a transient error
    }
  }

  return {
    plan,
    exp,
    code: currentSession?.code,
    user: {
      email: user.email,
      name: user.name,
      provider: user.provider,
      avatarUrl: user.avatarUrl ?? null,
    },
  };
}

async function getAccountState(request: Request, env: ApiEnv) {
  const cookies = parseCookies(request.headers.get("Cookie"));
  const session = await verifySessionToken(cookies.weng_session, getSessionSecret(env));
  let isPro = session?.plan === "pro";
  let expiresAt: number | null = isPro ? session?.exp ?? null : null;
  let user: AuthUser | null = session?.user ?? null;

  if (user?.email && env.DB) {
    try {
      const row = await env.DB.prepare(
        "SELECT plan, pro_expires_at, name, avatar_url, provider FROM users WHERE email = ?",
      )
        .bind(user.email)
        .first<{
          plan?: string;
          pro_expires_at?: number | null;
          name?: string | null;
          avatar_url?: string | null;
          provider?: string | null;
        }>();
      if (row) {
        const now = Date.now();
        if (row.plan === "pro" && (!row.pro_expires_at || Number(row.pro_expires_at) > now)) {
          isPro = true;
          expiresAt = row.pro_expires_at ? Number(row.pro_expires_at) : expiresAt;
        }
        user = {
          email: user.email,
          name: row.name || user.name,
          provider: "wechat",
          avatarUrl: row.avatar_url ?? user.avatarUrl ?? null,
        };
      }
    } catch {
      // Fallback to cookie session
    }
  }

  const usedToday = await getUsedToday(request, env);
  return {
    isPro,
    plan: isPro ? "pro" : "free",
    expiresAt,
    dailyLimit: DAILY_FREE_LIMIT,
    usedToday,
    remainingToday: isPro ? null : Math.max(0, DAILY_FREE_LIMIT - usedToday),
    hasServerTelegramToken: Boolean(pickTelegramBotToken(env)),
    demoRedeemCode: env.DEV_MODE === "1" || !env.PRO_REDEEM_CODES ? DEV_DEMO_CODE : null,
    user,
    authProviders: getAuthProviders(env),
  };
}

// --- Platform Resolvers ---

async function resolveTelegram(rawUrl: string, token: string) {
  if (!token) {
    throw new Error("服务端暂未配置 Telegram Bot Token，请联系站点管理员在 Cloudflare Pages 环境变量中配置 TELEGRAM_BOT_TOKEN。");
  }
  const normalized = normalizeUrl(rawUrl);
  const stickerMatch = normalized.match(/\/addstickers\/(\w+)/i);
  const emojiMatch = normalized.match(/\/addemoji\/(\w+)/i);
  const packName = stickerMatch?.[1] || emojiMatch?.[1];
  const isEmoji = Boolean(emojiMatch && !stickerMatch);
  if (!packName) {
    throw new Error("Telegram 链接格式不对，应为 https://t.me/addstickers/PackName 或 https://t.me/addemoji/PackName");
  }

  const resp = await fetch(
    `https://api.telegram.org/bot${encodeURIComponent(token)}/getStickerSet?name=${encodeURIComponent(packName)}`,
  );
  const data = (await resp.json()) as {
    ok?: boolean;
    description?: string;
    result?: {
      name?: string;
      title?: string;
      stickers?: Array<{
        file_id?: string;
        is_animated?: boolean;
        is_video?: boolean;
        emoji?: string;
      }>;
    };
  };

  if (!resp.ok || !data.ok || !data.result) {
    throw new Error(`获取 Telegram 表情包失败：${data.description || `HTTP ${resp.status}`}`);
  }

  const stickers = (data.result.stickers || []).map((s, idx) => ({
    index: idx + 1,
    fileId: s.file_id || "",
    format: s.is_animated ? "tgs" : s.is_video ? "webm" : "webp",
    emoji: s.emoji || "",
  }));

  return {
    platform: "telegram" as const,
    packName,
    title: data.result.title || packName,
    isEmoji,
    items: stickers,
  };
}

async function resolveLine(rawUrl: string) {
  const normalized = normalizeUrl(rawUrl);
  const match = normalized.match(/\/product\/(\d+)/);
  if (!match) {
    throw new Error("LINE 链接格式不对，应为 https://store.line.me/stickershop/product/12345678/...");
  }
  const packId = match[1];
  const metaUrl = `https://stickershop.line-scdn.net/stickershop/v1/product/${packId}/iphone/productInfo.meta`;
  const resp = await fetch(metaUrl, { headers: BROWSER_HEADERS });
  if (!resp.ok) {
    throw new Error(`获取 LINE 表情包信息失败（HTTP ${resp.status}）`);
  }
  const meta = (await resp.json()) as {
    title?: Record<string, string>;
    hasAnimation?: boolean;
    hasPopupBubble?: boolean;
    hasPopup?: boolean;
  };
  const hasAnimation = Boolean(meta.hasAnimation);
  const hasPopup = Boolean(meta.hasPopupBubble || meta.hasPopup);
  const title = meta.title?.["zh-Hans"] || meta.title?.["zh-Hant"] || meta.title?.en || `line_${packId}`;

  return {
    platform: "line" as const,
    packId,
    packName: `line_${packId}`,
    title,
    hasAnimation: hasAnimation || hasPopup,
    zipUrl: `/api/proxy?kind=line&pack_id=${encodeURIComponent(packId)}`,
  };
}

function pickBestMp4(variants?: Array<{ bitrate?: number; content_type?: string; url?: string }>): string | null {
  const mp4s = (variants || [])
    .filter((v) => v.url && ((v.content_type || "").toLowerCase().includes("mp4") || v.url.toLowerCase().includes(".mp4")))
    .sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
  return mp4s[0]?.url || null;
}

interface XResolveItem {
  mp4Url: string;
  width?: number;
  height?: number;
}

interface XResolveResult {
  tweetId: string;
  author: string;
  gifs: XResolveItem[];
  skippedVideos: number;
  skippedPhotos: number;
  quotedHasGif: boolean;
  source: "syndication" | "fxtwitter" | "vxtwitter";
}

function extractSyndicationMedia(data: Record<string, unknown>) {
  const list =
    (data.mediaDetails as Array<Record<string, unknown>> | undefined) ||
    ((data.extended_entities as Record<string, unknown> | undefined)?.media as Array<Record<string, unknown>> | undefined) ||
    [];
  const gifs: XResolveItem[] = [];
  const seen = new Set<string>();
  let skippedVideos = 0;
  let skippedPhotos = 0;

  for (const item of list) {
    const type = String(item.type || "").toLowerCase();
    if (type === "animated_gif") {
      const videoInfo = item.video_info as { variants?: Array<{ bitrate?: number; content_type?: string; url?: string }> } | undefined;
      const mp4Url = pickBestMp4(videoInfo?.variants);
      if (mp4Url && !seen.has(mp4Url)) {
        seen.add(mp4Url);
        const orig = item.original_info as { width?: number; height?: number } | undefined;
        gifs.push({ mp4Url, width: orig?.width, height: orig?.height });
      }
    } else if (type === "video") {
      skippedVideos++;
    } else if (type === "photo" || type === "image") {
      skippedPhotos++;
    }
  }
  return { gifs, skippedVideos, skippedPhotos };
}

async function fetchXSyndication(tweetId: string, username: string | null): Promise<XResolveResult> {
  const token = syndicationToken(tweetId);
  const resp = await fetch(
    `https://cdn.syndication.twimg.com/tweet-result?id=${encodeURIComponent(tweetId)}&lang=en&token=${encodeURIComponent(token)}`,
    { headers: BROWSER_HEADERS },
  );
  if (!resp.ok) throw new Error(`Syndication HTTP ${resp.status}`);
  const data = (await resp.json()) as Record<string, unknown>;
  if (data.__typename === "TweetTombstone" || (!data.id_str && !data.mediaDetails && !data.text)) {
    throw new Error("Syndication 未返回有效帖子");
  }
  const main = extractSyndicationMedia(data);
  const quoted = data.quoted_tweet && typeof data.quoted_tweet === "object"
    ? extractSyndicationMedia(data.quoted_tweet as Record<string, unknown>)
    : { gifs: [] };
  const user = data.user as { screen_name?: string } | undefined;
  return {
    tweetId: String(data.id_str || tweetId),
    author: user?.screen_name || username || "",
    gifs: main.gifs,
    skippedVideos: main.skippedVideos,
    skippedPhotos: main.skippedPhotos,
    quotedHasGif: quoted.gifs.length > 0,
    source: "syndication",
  };
}

function extractFxMedia(tweet: Record<string, unknown>) {
  const media = (tweet.media || {}) as {
    all?: Array<Record<string, unknown>>;
    videos?: Array<Record<string, unknown>>;
    photos?: Array<Record<string, unknown>>;
  };
  const list = media.all ?? [...(media.videos || []), ...(media.photos || [])];
  const gifs: XResolveItem[] = [];
  const seen = new Set<string>();
  let skippedVideos = 0;
  let skippedPhotos = 0;

  for (const item of list) {
    const type = String(item.type || "").toLowerCase();
    if (type === "gif" || type === "animated_gif") {
      const mp4Url = String(item.url || "") || pickBestMp4(item.variants as Array<{ bitrate?: number; content_type?: string; url?: string }> | undefined);
      if (mp4Url && !seen.has(mp4Url)) {
        seen.add(mp4Url);
        gifs.push({
          mp4Url,
          width: typeof item.width === "number" ? item.width : undefined,
          height: typeof item.height === "number" ? item.height : undefined,
        });
      }
    } else if (type === "video") {
      skippedVideos++;
    } else if (type === "photo" || type === "image") {
      skippedPhotos++;
    }
  }
  return { gifs, skippedVideos, skippedPhotos };
}

async function fetchXFxTwitter(tweetId: string, username: string | null): Promise<XResolveResult> {
  const userPart = username || "i";
  const resp = await fetch(`https://api.fxtwitter.com/${encodeURIComponent(userPart)}/status/${encodeURIComponent(tweetId)}`, {
    headers: BROWSER_HEADERS,
  });
  if (!resp.ok) throw new Error(`FxTwitter HTTP ${resp.status}`);
  const data = (await resp.json()) as { code?: number; message?: string; tweet?: Record<string, unknown> };
  if (data.code !== 200 || !data.tweet) {
    throw new Error(`FxTwitter 返回异常：${data.message || "未知错误"}`);
  }
  const main = extractFxMedia(data.tweet);
  const quoted = data.tweet.quote && typeof data.tweet.quote === "object"
    ? extractFxMedia(data.tweet.quote as Record<string, unknown>)
    : { gifs: [] };
  const authorObj = data.tweet.author as { screen_name?: string } | undefined;
  return {
    tweetId: String(data.tweet.id || tweetId),
    author: authorObj?.screen_name || username || "",
    gifs: main.gifs,
    skippedVideos: main.skippedVideos,
    skippedPhotos: main.skippedPhotos,
    quotedHasGif: quoted.gifs.length > 0,
    source: "fxtwitter",
  };
}

async function fetchXVxTwitter(tweetId: string, username: string | null): Promise<XResolveResult> {
  const userPart = username || "Twitter";
  const resp = await fetch(`https://api.vxtwitter.com/${encodeURIComponent(userPart)}/status/${encodeURIComponent(tweetId)}`, {
    headers: BROWSER_HEADERS,
  });
  if (!resp.ok) throw new Error(`VxTwitter HTTP ${resp.status}`);
  const data = (await resp.json()) as {
    tweetID?: string;
    user_screen_name?: string;
    media_extended?: Array<{ type?: string; url?: string; size?: { width?: number; height?: number } }>;
  };
  if (!data.tweetID && !data.media_extended) {
    throw new Error("VxTwitter 返回数据格式异常");
  }
  const gifs: XResolveItem[] = [];
  const seen = new Set<string>();
  let skippedVideos = 0;
  let skippedPhotos = 0;

  for (const item of data.media_extended || []) {
    const type = String(item.type || "").toLowerCase();
    if (type === "gif" || type === "animated_gif") {
      if (item.url && !seen.has(item.url)) {
        seen.add(item.url);
        gifs.push({ mp4Url: item.url, width: item.size?.width, height: item.size?.height });
      }
    } else if (type === "video") {
      skippedVideos++;
    } else if (type === "image" || type === "photo") {
      skippedPhotos++;
    }
  }
  return {
    tweetId: String(data.tweetID || tweetId),
    author: data.user_screen_name || username || "",
    gifs,
    skippedVideos,
    skippedPhotos,
    quotedHasGif: false,
    source: "vxtwitter",
  };
}

async function resolveX(rawUrl: string) {
  let target = normalizeUrl(rawUrl);
  const initialHost = new URL(target).hostname.toLowerCase();
  if (hostMatches(initialHost, "t.co")) {
    const expanded = await fetch(target, { redirect: "follow", headers: BROWSER_HEADERS });
    target = expanded.url;
  }

  const parsed = new URL(target);
  const match = parsed.pathname.match(/\/(?:([^/]+)\/)?(?:status|statuses)\/(\d+)/);
  if (!match) {
    throw new Error("X 链接格式不对，应为 https://x.com/用户名/status/帖子ID");
  }
  const rawUser = match[1];
  const tweetId = match[2];
  const username = !rawUser || rawUser.toLowerCase() === "i" || rawUser.toLowerCase() === "web" ? null : rawUser;

  const errors: string[] = [];
  let info: XResolveResult | null = null;
  for (const [name, fn] of [
    ["Syndication", fetchXSyndication],
    ["FxTwitter", fetchXFxTwitter],
    ["VxTwitter", fetchXVxTwitter],
  ] as const) {
    try {
      info = await fn(tweetId, username);
      break;
    } catch (err) {
      errors.push(`${name}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  if (!info) {
    throw new Error(`获取 X 帖子信息失败（${errors.join("；")}）`);
  }

  const safeAuthor = info.author.replace(/[^A-Za-z0-9_]+/g, "");
  const packName = safeAuthor ? `x_${safeAuthor}_${info.tweetId}` : `x_${info.tweetId}`;

  return {
    platform: "x" as const,
    tweetId: info.tweetId,
    author: info.author,
    packName,
    title: info.author ? `@${info.author} / ${info.tweetId}` : info.tweetId,
    skippedVideos: info.skippedVideos,
    skippedPhotos: info.skippedPhotos,
    quotedHasGif: info.quotedHasGif,
    items: info.gifs.map((g, idx) => ({
      index: idx + 1,
      format: "mp4" as const,
      width: g.width,
      height: g.height,
      proxyUrl: `/api/proxy?kind=media&url=${encodeURIComponent(g.mp4Url)}`,
    })),
  };
}

async function handleProxy(request: Request, env: ApiEnv): Promise<Response> {
  const url = new URL(request.url);
  const kind = url.searchParams.get("kind");

  if (kind === "line") {
    const packId = url.searchParams.get("pack_id") || "";
    if (!/^\d+$/.test(packId)) {
      return jsonResponse({ error: "无效的 LINE pack_id" }, 400);
    }
    const upstream = await fetch(
      `https://stickershop.line-scdn.net/stickershop/v1/product/${packId}/iphone/stickerpack@2x.zip`,
      { headers: BROWSER_HEADERS },
    );
    if (!upstream.ok) {
      return jsonResponse({ error: `下载 LINE ZIP 失败（HTTP ${upstream.status}）` }, upstream.status);
    }
    return new Response(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  if (kind === "tg") {
    const fileId = url.searchParams.get("file_id") || "";
    if (!fileId || fileId.length > 256) {
      return jsonResponse({ error: "无效的 Telegram file_id" }, 400);
    }
    const token = pickTelegramBotToken(env);
    if (!token) {
      return jsonResponse({ error: "服务端暂未配置 Telegram Bot Token" }, 503);
    }
    const fileInfoResp = await fetch(
      `https://api.telegram.org/bot${encodeURIComponent(token)}/getFile?file_id=${encodeURIComponent(fileId)}`,
    );
    const fileInfo = (await fileInfoResp.json()) as {
      ok?: boolean;
      description?: string;
      result?: { file_path?: string };
    };
    if (!fileInfoResp.ok || !fileInfo.ok || !fileInfo.result?.file_path) {
      return jsonResponse({ error: `Telegram getFile 失败：${fileInfo.description || fileInfoResp.status}` }, 502);
    }
    const filePath = fileInfo.result.file_path;
    const upstream = await fetch(`https://api.telegram.org/file/bot${encodeURIComponent(token)}/${filePath}`);
    if (!upstream.ok) {
      return jsonResponse({ error: `下载 Telegram 素材失败（HTTP ${upstream.status}）` }, upstream.status);
    }
    return new Response(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": upstream.headers.get("Content-Type") || "application/octet-stream",
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  if (kind === "media") {
    const targetUrl = url.searchParams.get("url") || "";
    let parsed: URL;
    try {
      parsed = new URL(targetUrl);
    } catch {
      return jsonResponse({ error: "无效的媒体链接" }, 400);
    }
    if (parsed.protocol !== "https:" || !ALLOWED_MEDIA_HOSTS.has(parsed.hostname.toLowerCase())) {
      return jsonResponse({ error: "该域名不在允许的白名单内" }, 403);
    }
    const upstream = await fetch(parsed.toString(), { headers: BROWSER_HEADERS });
    if (!upstream.ok) {
      return jsonResponse({ error: `下载媒体失败（HTTP ${upstream.status}）` }, upstream.status);
    }
    return new Response(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": upstream.headers.get("Content-Type") || "video/mp4",
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  return jsonResponse({ error: "不支持的代理类型" }, 400);
}

async function handlePayWebhook(request: Request, env: ApiEnv): Promise<Response> {
  const secret = env.PAY_WEBHOOK_SECRET?.trim();
  if (!secret) {
    return jsonResponse({ error: "PAY_WEBHOOK_SECRET 未配置" }, 501);
  }
  const rawBody = await request.text();
  const signature = request.headers.get("X-Signature") || "";
  const expected = await hmacSign(rawBody, secret);
  if (!signature || signature !== expected) {
    return jsonResponse({ error: "签名校验失败" }, 401);
  }

  // Generate an active Pro redeem code upon verified payment
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const rand = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
  const code = `WENG-${rand.slice(0, 4)}-${rand.slice(4, 8)}-${rand.slice(8, 12)}`;
  const now = Date.now();
  if (env.DB) {
    await env.DB.prepare(
      "INSERT INTO redeem_codes (code, status, plan, duration_days, created_at) VALUES (?, 'active', 'pro', 30, ?)",
    )
      .bind(code, now)
      .run();
  } else {
    await kvPut(env, `code:${code}`, "active");
  }

  return jsonResponse({ ok: true, code });
}

const WECHAT_CODE_TTL_MS = 5 * 60 * 1000;

async function verifyWechatMpSignature(url: URL, token: string): Promise<boolean> {
  const signature = (url.searchParams.get("signature") || "").trim().toLowerCase();
  const timestamp = url.searchParams.get("timestamp") || "";
  const nonce = url.searchParams.get("nonce") || "";
  if (!signature || !timestamp || !nonce) return false;
  const raw = [token, timestamp, nonce].sort().join("");
  const expected = await hashHex("SHA-1", raw);
  return expected === signature;
}

function extractXmlField(xml: string, tag: string): string {
  const cdataRe = new RegExp(`<${tag}>\\s*<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>\\s*</${tag}>`, "i");
  const cdataMatch = xml.match(cdataRe);
  if (cdataMatch) return cdataMatch[1];
  const plainRe = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, "i");
  const plainMatch = xml.match(plainRe);
  return plainMatch ? plainMatch[1].trim() : "";
}

async function handleWechatMpWebhook(request: Request, env: ApiEnv, url: URL): Promise<Response> {
  const token = env.WECHAT_MP_TOKEN?.trim();
  if (!token) {
    return jsonResponse({ error: "WECHAT_MP_TOKEN 未配置" }, 503);
  }

  const validSig = await verifyWechatMpSignature(url, token);
  if (!validSig) {
    return new Response("invalid signature", {
      status: 401,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  if (request.method === "GET") {
    const echostr = url.searchParams.get("echostr") || "";
    return new Response(echostr, {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const xml = await request.text();
  const toUser = extractXmlField(xml, "ToUserName");
  const fromUser = extractXmlField(xml, "FromUserName");
  const msgType = extractXmlField(xml, "MsgType").toLowerCase();
  const content = extractXmlField(xml, "Content").trim();
  const event = extractXmlField(xml, "Event").toLowerCase();

  const shouldIssueCode =
    Boolean(fromUser && toUser) &&
    ((msgType === "event" && event === "subscribe") ||
      (msgType === "text" && /^(登录|登陆|验证码|login|code|666)$/i.test(content)));

  if (!shouldIssueCode) {
    return new Response("success", {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const now = Date.now();
  const expiresAt = now + WECHAT_CODE_TTL_MS;
  const code = randomSixDigitCode();

  if (env.DB) {
    await env.DB.prepare("DELETE FROM wechat_login_codes WHERE expires_at < ?").bind(now).run();
    await env.DB.prepare(
      "INSERT INTO wechat_login_codes (code, openid, expires_at, used, created_at) VALUES (?, ?, ?, 0, ?) ON CONFLICT(code) DO UPDATE SET openid = excluded.openid, expires_at = excluded.expires_at, used = 0, created_at = excluded.created_at",
    )
      .bind(code, fromUser, expiresAt, now)
      .run();
  } else {
    await kvPut(env, `wxcode:${code}`, JSON.stringify({ openid: fromUser, expiresAt, used: false }), 300);
  }

  const replyText = `【翁叔表情包】登录验证码：${code}（5分钟内有效，请回到网页输入完成登录）`;
  const replyXml = `<xml>
  <ToUserName><![CDATA[${fromUser}]]></ToUserName>
  <FromUserName><![CDATA[${toUser}]]></FromUserName>
  <CreateTime>${Math.floor(now / 1000)}</CreateTime>
  <MsgType><![CDATA[text]]></MsgType>
  <Content><![CDATA[${replyText}]]></Content>
</xml>`;

  return new Response(replyXml, {
    status: 200,
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}

async function handleWechatVerify(request: Request, env: ApiEnv, isHttps: boolean): Promise<Response> {
  const body = (await request.json()) as { code?: string };
  const code = (body.code || "").trim();
  if (!/^\d{6}$/.test(code)) {
    return jsonResponse({ error: "请输入 6 位数字验证码" }, 400);
  }

  const now = Date.now();
  let openid = "";

  if (env.DB) {
    const row = await env.DB.prepare(
      "SELECT openid, expires_at, used FROM wechat_login_codes WHERE code = ?",
    )
      .bind(code)
      .first<{ openid?: string; expires_at?: number; used?: number }>();

    if (!row || !row.openid || Number(row.used) !== 0 || Number(row.expires_at) <= now) {
      return jsonResponse({ error: "验证码无效或已过期，请在公众号发送「登录」重新获取" }, 400);
    }

    await env.DB.prepare("UPDATE wechat_login_codes SET used = 1 WHERE code = ? AND used = 0")
      .bind(code)
      .run();
    openid = row.openid;
  } else {
    const raw = await kvGet(env, `wxcode:${code}`);
    if (!raw) {
      return jsonResponse({ error: "验证码无效或已过期，请在公众号发送「登录」重新获取" }, 400);
    }
    let parsed: { openid?: string; expiresAt?: number; used?: boolean } | null = null;
    try {
      parsed = JSON.parse(raw) as { openid?: string; expiresAt?: number; used?: boolean };
    } catch {
      parsed = null;
    }
    if (!parsed?.openid || parsed.used || !parsed.expiresAt || parsed.expiresAt <= now) {
      return jsonResponse({ error: "验证码无效或已过期，请在公众号发送「登录」重新获取" }, 400);
    }
    await kvPut(env, `wxcode:${code}`, JSON.stringify({ ...parsed, used: true }), 60);
    openid = parsed.openid;
  }

  const hash12 = (await hashHex("SHA-256", openid)).slice(0, 12);
  const user: AuthUser & { providerUid: string } = {
    email: `wx_${hash12}@wechat.local`,
    name: `微信用户 ${hash12.slice(0, 4).toUpperCase()}`,
    provider: "wechat",
    avatarUrl: null,
    providerUid: openid,
  };

  const cookies = parseCookies(request.headers.get("Cookie"));
  const currentSession = await verifySessionToken(cookies.weng_session, getSessionSecret(env));
  const nextSession = await upsertUserAndResolveSession(user, currentSession, env);
  const maxAgeSeconds = Math.max(60, Math.floor((nextSession.exp - now) / 1000));
  const token = await createSessionToken(nextSession, getSessionSecret(env));
  const cookie = buildCookieHeader("weng_session", token, maxAgeSeconds, isHttps);
  const usedToday = await getUsedToday(request, env);
  const isPro = nextSession.plan === "pro";

  return jsonResponse(
    {
      ok: true,
      account: {
        isPro,
        plan: isPro ? "pro" : "free",
        expiresAt: isPro ? nextSession.exp : null,
        dailyLimit: DAILY_FREE_LIMIT,
        usedToday,
        remainingToday: isPro ? null : Math.max(0, DAILY_FREE_LIMIT - usedToday),
        hasServerTelegramToken: Boolean(pickTelegramBotToken(env)),
        demoRedeemCode: env.DEV_MODE === "1" || !env.PRO_REDEEM_CODES ? DEV_DEMO_CODE : null,
        user: nextSession.user ?? null,
        authProviders: getAuthProviders(env),
      },
    },
    200,
    { "Set-Cookie": cookie },
  );
}

export async function handleApiRequest(request: Request, env: ApiEnv): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const isHttps = url.protocol === "https:";

  try {
    if (path === "/api/account" && request.method === "GET") {
      const account = await getAccountState(request, env);
      return jsonResponse(account);
    }

    if (path === "/api/auth/wechat/mp-webhook" && (request.method === "GET" || request.method === "POST")) {
      return await handleWechatMpWebhook(request, env, url);
    }

    if (path === "/api/auth/wechat/verify" && request.method === "POST") {
      return await handleWechatVerify(request, env, isHttps);
    }

    if (path === "/api/redeem" && request.method === "POST") {
      const body = (await request.json()) as { code?: string; email?: string };
      const code = (body.code || "").trim().toUpperCase();
      const cookies = parseCookies(request.headers.get("Cookie"));
      const existingSession = await verifySessionToken(cookies.weng_session, getSessionSecret(env));
      const email = body.email?.trim() || existingSession?.user?.email || undefined;
      const check = await redeemCodeInStore(code, email, env);
      if (!check.valid) {
        return jsonResponse({ error: "兑换码无效或已过期，请检查后重试" }, 400);
      }
      const maxAgeSeconds = check.durationDays * 24 * 60 * 60;
      const exp = Date.now() + maxAgeSeconds * 1000;
      const token = await createSessionToken(
        { plan: "pro", code, exp, user: existingSession?.user },
        getSessionSecret(env),
      );
      const cookie = buildCookieHeader("weng_session", token, maxAgeSeconds, isHttps);
      const usedToday = await getUsedToday(request, env);
      return jsonResponse(
        {
          ok: true,
          account: {
            isPro: true,
            plan: "pro",
            expiresAt: exp,
            dailyLimit: DAILY_FREE_LIMIT,
            usedToday,
            remainingToday: null,
            hasServerTelegramToken: Boolean(pickTelegramBotToken(env)),
            demoRedeemCode: env.DEV_MODE === "1" || !env.PRO_REDEEM_CODES ? DEV_DEMO_CODE : null,
            user: existingSession?.user ?? null,
            authProviders: getAuthProviders(env),
          },
        },
        200,
        { "Set-Cookie": cookie },
      );
    }

    if (path === "/api/logout" && request.method === "POST") {
      const clearCookie = buildCookieHeader("weng_session", "", 0, isHttps);
      const usedToday = await getUsedToday(request, env);
      return jsonResponse(
        {
          ok: true,
          account: {
            isPro: false,
            plan: "free",
            expiresAt: null,
            dailyLimit: DAILY_FREE_LIMIT,
            usedToday,
            remainingToday: Math.max(0, DAILY_FREE_LIMIT - usedToday),
            hasServerTelegramToken: Boolean(pickTelegramBotToken(env)),
            demoRedeemCode: env.DEV_MODE === "1" || !env.PRO_REDEEM_CODES ? DEV_DEMO_CODE : null,
            user: null,
            authProviders: getAuthProviders(env),
          },
        },
        200,
        { "Set-Cookie": clearCookie },
      );
    }

    if (path === "/api/resolve" && request.method === "POST") {
      const account = await getAccountState(request, env);
      if (!FREE_PERIOD_OPEN && !account.isPro && (account.remainingToday ?? 0) <= 0) {
        return jsonResponse(
          {
            error: `今日免费额度（${DAILY_FREE_LIMIT} 次）已用完，请明日再来或使用兑换码升级 Pro 解锁不限次数。`,
            quotaExceeded: true,
          },
          429,
        );
      }

      const body = (await request.json()) as { url?: string };
      const targetUrl = (body.url || "").trim();
      if (!targetUrl) {
        return jsonResponse({ error: "请输入表情包或 X 帖子链接" }, 400);
      }

      const platform = detectPlatform(targetUrl);
      if (!platform) {
        return jsonResponse(
          { error: "无法识别该链接，目前支持 Telegram、LINE 和 X (Twitter) 链接" },
          400,
        );
      }

      let resolved: unknown;
      let shouldCountQuota = false;

      if (platform === "telegram") {
        const token = pickTelegramBotToken(env);
        const tg = await resolveTelegram(targetUrl, token);
        shouldCountQuota = tg.items.length > 0;
        resolved = tg;
      } else if (platform === "line") {
        const line = await resolveLine(targetUrl);
        shouldCountQuota = line.hasAnimation;
        resolved = line;
      } else {
        const x = await resolveX(targetUrl);
        shouldCountQuota = x.items.length > 0;
        resolved = x;
      }

      let usedToday = account.usedToday;
      if (shouldCountQuota && !account.isPro) {
        usedToday = await incrementUsedToday(request, env);
      }

      return jsonResponse({
        ...(resolved as Record<string, unknown>),
        account: {
          ...account,
          usedToday,
          remainingToday: account.isPro ? null : Math.max(0, DAILY_FREE_LIMIT - usedToday),
        },
      });
    }

    if (path === "/api/proxy" && request.method === "GET") {
      return await handleProxy(request, env);
    }

    if (path === "/api/webhook/pay" && request.method === "POST") {
      return await handlePayWebhook(request, env);
    }

    return jsonResponse({ error: "API 路由不存在" }, 404);
  } catch (err) {
    const message = err instanceof Error ? err.message : "服务内部错误";
    return jsonResponse({ error: message }, 400);
  }
}
