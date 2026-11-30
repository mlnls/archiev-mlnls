import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Account } from "./Account";
import { Boxes } from "./Boxes";
import { Hub } from "./Hub";
import { api, ApiError, errorText, onUnauthorized } from "./api";
import { Duel } from "./Duel";
import { Lobby } from "./Lobby";
import { Omok } from "./Omok";
import { Solo } from "./Solo";

export type Go = (path: string) => void;
type Me = { username: string } | null | undefined;

/** 라이브러리 없이 주소 하나로 화면을 고릅니다: / · /signal · /solo · /r/코드 · /boxes · /omok · /account */
function usePath(): [string, Go] {
  const [path, setPath] = useState(() => location.pathname);
  useEffect(() => {
    const onPop = () => setPath(location.pathname);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const go = useCallback<Go>((p) => {
    if (p !== location.pathname) history.pushState(null, "", p);
    setPath(p);
    window.scrollTo(0, 0);
  }, []);
  return [path, go];
}

export function App() {
  const [path, go] = usePath();
  const [me, setMe] = useState<Me>(undefined);

  useEffect(() => {
    api<{ username: string }>("/auth/me").then(setMe, () => setMe(null));
    const out = () => setMe(null);
    onUnauthorized.addEventListener("401", out);
    return () => onUnauthorized.removeEventListener("401", out);
  }, []);

  const room = /^\/r\/([A-Za-z0-9]{5})\/?$/.exec(path)?.[1]?.toUpperCase();
  let screen;
  if (me === undefined) screen = <p className="muted center">불러오는 중…</p>;
  else if (me === null) screen = <Auth onDone={setMe} joining={room} />;
  else if (room) screen = <Duel key={room} code={room} go={go} />;
  else if (path === "/solo") screen = <Solo go={go} />;
  else if (path === "/account") screen = <Account me={me} go={go} onLogout={() => setMe(null)} />;
  else if (path === "/signal") screen = <Lobby me={me} go={go} />;
  else if (path === "/boxes") screen = <Boxes go={go} />;
  else if (path === "/omok") screen = <Omok go={go} />;
  else screen = <Hub go={go} />;

  return (
    <>
      <header className="site-bar">
        <div className="site-bar-in">
          <a
            className="wordmark"
            href="/"
            aria-label="게임 목록으로"
            onClick={(e) => {
              e.preventDefault();
              go("/");
            }}
          >
            <span className="wm-text">
              <b>mlnl</b>
              <span className="wm-path">/game</span>
            </span>
            <i className="wm-cursor" aria-hidden="true" />
          </a>
          {me ? (
            <a
              className="bar-link"
              href="/account"
              onClick={(e) => {
                e.preventDefault();
                go("/account");
              }}
            >
              {me.username}
            </a>
          ) : null}
        </div>
      </header>
      <main className="page">{screen}</main>
    </>
  );
}

function Auth({ onDone, joining }: { onDone: (me: { username: string }) => void; joining?: string }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (mode === "signup" && password !== confirm) return setError("비밀번호 확인이 다릅니다");
    setBusy(true);
    setError(null);
    try {
      onDone(await api<{ username: string }>(`/auth/${mode}`, { json: { username, password } }));
    } catch (err) {
      setError(err instanceof ApiError && err.status === 409 && mode === "signup" ? "이미 있는 아이디입니다. 로그인해 주세요" : errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth">
      <h1 className="title mono">mlnl games</h1>
      <p className="muted">
        {joining ? `방 ${joining}에 들어가려면 로그인해 주세요.` : "1:1 두뇌 게임 세 가지: Signal(수식 추리), 상자 7개, 입찰 오목."}
      </p>
      <div className="tabs" role="tablist">
        {(["login", "signup"] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} className="tab" onClick={() => (setMode(m), setError(null))}>
            {m === "login" ? "로그인" : "회원가입"}
          </button>
        ))}
      </div>
      <form className="form" onSubmit={submit}>
        <label>
          아이디
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" required minLength={2} maxLength={20} />
        </label>
        <label>
          비밀번호
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={8} />
        </label>
        {mode === "signup" ? (
          <label>
            비밀번호 확인
            <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required minLength={8} />
          </label>
        ) : null}
        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}
        <button className="btn primary" disabled={busy}>
          {mode === "login" ? "로그인" : "가입하고 시작"}
        </button>
      </form>
    </section>
  );
}
