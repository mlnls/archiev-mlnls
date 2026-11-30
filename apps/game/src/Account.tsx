import { useCallback, useEffect, useState } from "react";
import { api, errorText, type SessionInfo } from "./api";
import type { Go } from "./App";

/** 사용자 에이전트 문자열에서 "Chrome · macOS" 정도만 뽑습니다 */
function device(ua: string) {
  const os = /iPhone|iPad/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Mac OS X/.test(ua) ? "macOS" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "알 수 없는 기기";
  const browser = /Edg\//.test(ua) ? "Edge" : /Whale\//.test(ua) ? "Whale" : /SamsungBrowser/.test(ua) ? "Samsung Internet" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "";
  return browser ? `${browser} · ${os}` : os;
}

const ago = (t: number) => {
  const m = Math.round((Date.now() - t) / 60_000);
  if (m < 2) return "방금";
  if (m < 60) return `${m}분 전`;
  if (m < 60 * 24) return `${Math.round(m / 60)}시간 전`;
  return `${Math.round(m / 60 / 24)}일 전`;
};

export function Account({ me, go, onLogout }: { me: { username: string }; go: Go; onLogout: () => void }) {
  const [sessions, setSessions] = useState<SessionInfo[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => api<SessionInfo[]>("/auth/sessions").then(setSessions, (e) => setError(errorText(e))), []);
  useEffect(() => void load(), [load]);

  const run = async (fn: () => Promise<unknown>) => {
    setError(null);
    try {
      await fn();
      await load();
    } catch (e) {
      setError(errorText(e));
    }
  };

  async function logout() {
    await api("/auth/logout", { json: {} }).catch(() => {});
    onLogout();
    go("/");
  }

  return (
    <div className="account">
      <h1 className="title small">{me.username}</h1>
      <section>
        <h2>로그인한 기기</h2>
        <p className="muted">30일 동안 쓰지 않은 기기는 자동으로 로그아웃됩니다. 모르는 기기가 있으면 로그아웃시키고 비밀번호를 바꾸세요.</p>
        <ul className="sessions">
          {sessions?.map((s) => (
            <li key={s.id}>
              <div>
                <b>{device(s.userAgent)}</b> {s.current ? <span className="tag">이 기기</span> : null}
                <p className="muted">
                  마지막 사용 {ago(s.lastSeen)} · 처음 로그인 {new Date(s.createdAt).toLocaleDateString("ko-KR")}
                </p>
              </div>
              {s.current ? null : (
                <button className="btn small" onClick={() => void run(() => api(`/auth/sessions/${s.id}`, { method: "DELETE" }))}>
                  로그아웃
                </button>
              )}
            </li>
          ))}
        </ul>
        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="row-actions">
          {sessions && sessions.length > 1 ? (
            <button className="btn" onClick={() => void run(() => api("/auth/logout-others", { json: {} }))}>
              다른 기기 모두 로그아웃
            </button>
          ) : null}
          <button className="btn ghost" onClick={() => void logout()}>
            이 기기에서 로그아웃
          </button>
        </div>
      </section>
    </div>
  );
}
