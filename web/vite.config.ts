import type { IncomingMessage, ServerResponse } from "node:http";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { handleApiRequest, type ApiEnv } from "./server/api-handler";

function localEdgeApiPlugin(): Plugin {
  return {
    name: "weng-emoji-local-edge-api",
    configureServer(server) {
      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next) => {
        if (!req.url || !req.url.startsWith("/api/")) {
          next();
          return;
        }

        try {
          const origin = `http://${req.headers.host || "localhost:5173"}`;
          const headers = new Headers();
          for (const [key, val] of Object.entries(req.headers)) {
            if (typeof val === "string") headers.set(key, val);
            else if (Array.isArray(val)) headers.set(key, val.join(", "));
          }

          let body: ArrayBuffer | undefined;
          if (req.method && req.method !== "GET" && req.method !== "HEAD") {
            const chunks: Buffer[] = [];
            for await (const chunk of req) {
              chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
            }
            const merged = Buffer.concat(chunks);
            body = merged.buffer.slice(merged.byteOffset, merged.byteOffset + merged.byteLength);
          }

          const webReq = new Request(new URL(req.url, origin), {
            method: req.method || "GET",
            headers,
            body,
          });

          const env: ApiEnv = {
            TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN,
            TELEGRAM_BOT_TOKENS: process.env.TELEGRAM_BOT_TOKENS,
            SESSION_SECRET: process.env.SESSION_SECRET,
            PRO_REDEEM_CODES: process.env.PRO_REDEEM_CODES,
            PAY_WEBHOOK_SECRET: process.env.PAY_WEBHOOK_SECRET,
            WECHAT_MP_TOKEN: process.env.WECHAT_MP_TOKEN,
            WECHAT_MP_NAME: process.env.WECHAT_MP_NAME,
            WECHAT_MP_QR_URL: process.env.WECHAT_MP_QR_URL,
            DEV_MODE: "1",
          };

          const webRes = await handleApiRequest(webReq, env);
          res.statusCode = webRes.status;
          const setCookies =
            typeof webRes.headers.getSetCookie === "function" ? webRes.headers.getSetCookie() : [];
          webRes.headers.forEach((value, key) => {
            if (key.toLowerCase() === "set-cookie" && setCookies.length > 0) return;
            res.setHeader(key, value);
          });
          if (setCookies.length > 0) {
            res.setHeader("Set-Cookie", setCookies);
          }

          const ab = await webRes.arrayBuffer();
          res.end(Buffer.from(ab));
        } catch (err) {
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.end(
            JSON.stringify({
              error: err instanceof Error ? err.message : "Local API middleware error",
            }),
          );
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localEdgeApiPlugin()],
  optimizeDeps: {
    exclude: ["@ffmpeg/ffmpeg", "@ffmpeg/util"],
  },
  server: {
    port: 5173,
  },
});
