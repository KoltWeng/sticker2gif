import { describe, expect, it } from "vitest";
import {
  detectPlatform,
  handleApiRequest,
  pickTelegramBotToken,
  syndicationToken,
  type ApiEnv,
} from "./api-handler";

describe("web edge api-handler", () => {
  it("detects Telegram, LINE, and X URLs accurately", () => {
    expect(detectPlatform("https://t.me/addstickers/GreenBun")).toBe("telegram");
    expect(detectPlatform("https://t.me/addemoji/SampleEmoji")).toBe("telegram");
    expect(detectPlatform("https://store.line.me/stickershop/product/12345678/zh-Hant")).toBe("line");
    expect(detectPlatform("https://x.com/alice/status/1899999999999999999")).toBe("x");
    expect(detectPlatform("https://twitter.com/i/web/status/1899999999999999999")).toBe("x");
    expect(detectPlatform("https://t.co/xyz")).toBe("x");
    expect(detectPlatform("https://example.com/foo")).toBeNull();
  });

  it("computes non-empty syndication token", () => {
    const token = syndicationToken("1628832338187636740");
    expect(token.length).toBeGreaterThan(5);
    expect(token).not.toContain(".");
    expect(token).not.toContain("0");
  });

  it("blocks non-whitelisted media proxy URLs against SSRF", async () => {
    const env: ApiEnv = { DEV_MODE: "1" };
    const req = new Request("http://localhost/api/proxy?kind=media&url=https://evil.example.com/a.mp4");
    const resp = await handleApiRequest(req, env);
    expect(resp.status).toBe(403);
  });

  it("supports Pro redeem flow with signed HttpOnly cookie and logout", async () => {
    const env: ApiEnv = { DEV_MODE: "1", SESSION_SECRET: "unit-test-secret" };

    // 1. Default free state
    const acc1 = await handleApiRequest(new Request("http://localhost/api/account"), env);
    expect(acc1.status).toBe(200);
    const data1 = (await acc1.json()) as { isPro: boolean; dailyLimit: number };
    expect(data1.isPro).toBe(false);
    expect(data1.dailyLimit).toBe(5);

    // 2. Reject invalid redeem code
    const bad = await handleApiRequest(
      new Request("http://localhost/api/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: "INVALID-CODE" }),
      }),
      env,
    );
    expect(bad.status).toBe(400);

    // 3. Accept demo redeem code and issue signed session cookie
    const ok = await handleApiRequest(
      new Request("http://localhost/api/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: "WENG-PRO-2026" }),
      }),
      env,
    );
    expect(ok.status).toBe(200);
    const setCookie = ok.headers.get("Set-Cookie") || "";
    expect(setCookie).toContain("weng_session=");
    expect(setCookie).toContain("HttpOnly");

    const cookiePair = setCookie.split(";")[0];

    // 4. Subsequent /api/account with signed cookie returns Pro
    const acc2 = await handleApiRequest(
      new Request("http://localhost/api/account", {
        headers: { Cookie: cookiePair },
      }),
      env,
    );
    const data2 = (await acc2.json()) as { isPro: boolean; plan: string };
    expect(data2.isPro).toBe(true);
    expect(data2.plan).toBe("pro");
  });

  it("rotates server-side TELEGRAM_BOT_TOKENS pool cleanly", () => {
    const env: ApiEnv = { TELEGRAM_BOT_TOKENS: "tok-a, tok-b", TELEGRAM_BOT_TOKEN: "tok-c" };
    const picked = [
      pickTelegramBotToken(env),
      pickTelegramBotToken(env),
      pickTelegramBotToken(env),
    ];
    expect(new Set(picked)).toEqual(new Set(["tok-a", "tok-b", "tok-c"]));
    expect(pickTelegramBotToken({})).toBe("");
  });

  it("handles WeChat MP webhook verification, 6-digit code login, replay protection, and logout", async () => {
    const token = "WengTestToken2026";
    const env: ApiEnv = {
      DEV_MODE: "1",
      SESSION_SECRET: "wechat-unit-secret",
      WECHAT_MP_TOKEN: token,
      WECHAT_MP_NAME: "翁叔表情包",
    };

    const timestamp = "1796130000";
    const nonce = "abc12345";
    const rawSig = [token, timestamp, nonce].sort().join("");
    const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(rawSig));
    const sig = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");

    // 1. Reject invalid signature
    const badEcho = await handleApiRequest(
      new Request(
        `http://localhost/api/auth/wechat/mp-webhook?signature=deadbeef&timestamp=${timestamp}&nonce=${nonce}&echostr=hello`,
      ),
      env,
    );
    expect(badEcho.status).toBe(401);

    // 2. Accept valid GET echostr
    const okEcho = await handleApiRequest(
      new Request(
        `http://localhost/api/auth/wechat/mp-webhook?signature=${sig}&timestamp=${timestamp}&nonce=${nonce}&echostr=echo_ok_123`,
      ),
      env,
    );
    expect(okEcho.status).toBe(200);
    expect(await okEcho.text()).toBe("echo_ok_123");

    // 3. POST "登录" message issues a 6-digit numeric login code in XML reply
    const xmlBody = `<xml>
      <ToUserName><![CDATA[gh_test_mp]]></ToUserName>
      <FromUserName><![CDATA[oUserOpenId_998877]]></FromUserName>
      <CreateTime>1796130001</CreateTime>
      <MsgType><![CDATA[text]]></MsgType>
      <Content><![CDATA[登录]]></Content>
    </xml>`;
    const postRes = await handleApiRequest(
      new Request(
        `http://localhost/api/auth/wechat/mp-webhook?signature=${sig}&timestamp=${timestamp}&nonce=${nonce}`,
        { method: "POST", body: xmlBody },
      ),
      env,
    );
    expect(postRes.status).toBe(200);
    const replyXml = await postRes.text();
    const match = replyXml.match(/登录验证码：(\d{6})/);
    expect(match).not.toBeNull();
    const code = match![1];

    // 4. Verify 6-digit code signs user in with HttpOnly weng_session cookie
    const verifyRes = await handleApiRequest(
      new Request("http://localhost/api/auth/wechat/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      }),
      env,
    );
    expect(verifyRes.status).toBe(200);
    const setCookie = verifyRes.headers.get("Set-Cookie") || "";
    expect(setCookie).toContain("weng_session=");
    expect(setCookie).toContain("HttpOnly");
    const verifyJson = (await verifyRes.json()) as {
      ok: boolean;
      account: { user: { provider: string; name: string } | null; authProviders: { wechat: boolean } };
    };
    expect(verifyJson.ok).toBe(true);
    expect(verifyJson.account.user?.provider).toBe("wechat");
    expect(verifyJson.account.authProviders.wechat).toBe(true);

    // 5. Reusing the same 6-digit code must be rejected
    const replayRes = await handleApiRequest(
      new Request("http://localhost/api/auth/wechat/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      }),
      env,
    );
    expect(replayRes.status).toBe(400);

    // 6. /api/account with session cookie returns logged-in WeChat user
    const cookiePair = setCookie.split(";")[0];
    const accRes = await handleApiRequest(
      new Request("http://localhost/api/account", { headers: { Cookie: cookiePair } }),
      env,
    );
    const accJson = (await accRes.json()) as { user: { provider: string } | null };
    expect(accJson.user?.provider).toBe("wechat");

    // 7. /api/logout clears user
    const outRes = await handleApiRequest(
      new Request("http://localhost/api/logout", { method: "POST", headers: { Cookie: cookiePair } }),
      env,
    );
    const outJson = (await outRes.json()) as { account: { user: null } };
    expect(outJson.account.user).toBeNull();
  });
});
