export type Platform = "telegram" | "line" | "x";
export type QualityPreset = "original" | "wechat";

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

export interface DemoUser {
  name: string;
  email: string;
  provider: "email" | "google" | "github" | "wechat";
  initials?: string;
}

export interface AccountState {
  isPro: boolean;
  plan: "free" | "pro";
  expiresAt: number | null;
  dailyLimit: number;
  usedToday: number;
  remainingToday: number | null;
  hasServerTelegramToken: boolean;
  demoRedeemCode: string | null;
  user?: AuthUser | null;
  authProviders?: AuthProviders;
}

export interface TelegramResolveItem {
  index: number;
  fileId: string;
  format: "tgs" | "webm" | "webp";
  emoji: string;
}

export interface XResolveItem {
  index: number;
  format: "mp4";
  width?: number;
  height?: number;
  proxyUrl: string;
}

export type ResolveResponse =
  | {
      platform: "telegram";
      packName: string;
      title: string;
      isEmoji: boolean;
      items: TelegramResolveItem[];
      account: AccountState;
    }
  | {
      platform: "line";
      packId: string;
      packName: string;
      title: string;
      hasAnimation: boolean;
      zipUrl: string;
      account: AccountState;
    }
  | {
      platform: "x";
      tweetId: string;
      author: string;
      packName: string;
      title: string;
      skippedVideos: number;
      skippedPhotos: number;
      quotedHasGif: boolean;
      items: XResolveItem[];
      account: AccountState;
    };

export interface ConvertedGif {
  id: string;
  index: number;
  fileName: string;
  blob: Blob;
  objectUrl: string;
  sizeBytes: number;
  sourceTag: string;
}

export interface LogEntry {
  id: number;
  text: string;
  level: "info" | "success" | "error" | "muted";
}
