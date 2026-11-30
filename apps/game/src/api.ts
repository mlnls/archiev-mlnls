import type { Signal } from "../shared/rules";
import type { RoomView } from "../server/rooms";

export type { RoomView };
export type Guess = { guess: string; signals: Signal[] };
export type SoloView = { id: string; guesses: Guess[]; done: "solved" | "gaveup" | null; answer: string | null };
export type Stats = { solo: { solved: number; gaveUp: number; best: number | null; avg: number | null }; duel: { win: number; lose: number; draw: number } };
export type SessionInfo = { id: number; current: boolean; userAgent: string; createdAt: number; lastSeen: number };

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** 401이 오면 로그인 화면으로 돌아가도록 알립니다 */
export const onUnauthorized = new EventTarget();

export async function api<T>(path: string, init: { method?: string; json?: unknown } = {}): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method: init.method ?? (init.json === undefined ? "GET" : "POST"),
    headers: init.json === undefined ? undefined : { "Content-Type": "application/json" },
    body: init.json === undefined ? undefined : JSON.stringify(init.json),
    credentials: "same-origin",
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith("/auth/login") && !path.startsWith("/auth/signup")) onUnauthorized.dispatchEvent(new Event("401"));
    throw new ApiError(res.status, data.error ?? `요청이 실패했습니다 (${res.status})`);
  }
  return data as T;
}

export const errorText = (e: unknown) => (e instanceof Error ? e.message : "문제가 생겼습니다");
