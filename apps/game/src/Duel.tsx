import { useCallback, useEffect, useRef, useState } from "react";
import { checkEquation, LENGTH } from "../shared/rules";
import { api, errorText, type RoomView } from "./api";
import type { Go } from "./App";
import { Keypad, knownKeys, Row, useEntry } from "./Board";

const REASON = { solved: "수식을 맞혔습니다", draw: "같은 차례에 둘 다 맞혔습니다. 다시 하세요", forfeit: "상대가 나갔습니다" } as const;

const hint = (value: string) => {
  if (value.length < LENGTH) return "예: 123+4=127, 2^3^2=512";
  const check = checkEquation(value);
  return check.ok ? "참인 수식입니다. 내기를 누르세요" : check.reason;
};

/** 1:1 대전. 방에 들어가면 SSE로 상태를 받고, 행동은 POST로 보냅니다 */
export function Duel({ code, go }: { code: string; go: Go }) {
  const [view, setViewRaw] = useState<RoomView | null>(null);
  // POST 응답과 SSE 이벤트는 다른 연결이라 순서가 뒤바뀔 수 있습니다. 더 새 상태만 받습니다
  const setView = useCallback((v: RoomView) => setViewRaw((cur) => (cur && cur.rev > v.rev ? cur : v)), []);
  const [error, setError] = useState<string | null>(null);
  const [fatal, setFatal] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let es: EventSource | null = null;
    let cancelled = false;
    api<RoomView>(`/rooms/${code}/join`, { json: {} })
      .then((v) => {
        if (cancelled) return;
        setView(v);
        es = new EventSource(`/api/rooms/${code}/events`);
        es.addEventListener("state", (e) => setView(JSON.parse((e as MessageEvent).data) as RoomView));
        // 끊기면 EventSource가 알아서 다시 붙습니다. 그 사이에 방이 사라졌는지만 확인합니다
        es.onerror = () => void api<RoomView>(`/rooms/${code}`).then(setView, (e) => setFatal(errorText(e)));
      })
      .catch((e) => setFatal(errorText(e)));
    return () => {
      cancelled = true;
      es?.close();
    };
  }, [code, setView]);

  const act = useCallback(
    async (path: string, json: unknown = {}) => {
      setError(null);
      try {
        setView(await api<RoomView>(`/rooms/${code}/${path}`, { json }));
        return true;
      } catch (e) {
        setError(errorText(e));
        return false;
      }
    },
    [code, setView],
  );

  const phase = view?.phase;
  const setup = phase === "setup" && !view?.you.secret;
  const playing = phase === "play" && !view?.you.pending;
  // 같은 차례에 두 번 내지 않게 막습니다. 앞 차례 응답이 늦게 와도 다음 차례 입력은 막지 않도록 차례별로 기억합니다
  const sentFor = useRef<string | null>(null);
  const turn = setup ? "secret" : `guess:${view?.round ?? 0}`;
  const submit = useCallback(
    async (value: string) => {
      if (sentFor.current === turn) return;
      sentFor.current = turn;
      if (!(await send(value))) sentFor.current = null;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setup, playing, act, turn],
  );
  /** 보냈으면 true. 화면 검사에서 걸리거나 서버가 거절하면 false */
  const send = async (value: string): Promise<boolean> => {
    // 내자마자 입력칸을 비웁니다. 응답을 기다렸다 비우면 그 사이 열린 다음 차례에 치던 글자가 지워집니다
    if (setup) {
      const check = checkEquation(value);
      if (!check.ok) {
        setError(check.reason);
        return false;
      }
      entry.setValue("");
      if (await act("secret", { secret: value })) return true;
    } else if (playing) {
      entry.setValue("");
      if (await act("guess", { guess: value })) return true;
    } else return false;
    entry.setValue(value);
    return false;
  };
  const entry = useEntry(submit, setup || playing);

  async function leave() {
    if ((phase === "play" || phase === "setup") && view?.opp && !confirm("지금 나가면 기권패입니다. 나갈까요?")) return;
    await api(`/rooms/${code}/leave`, { json: {} }).catch(() => {});
    go("/signal");
  }

  async function copy() {
    await navigator.clipboard.writeText(`${location.origin}/r/${code}`).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  if (fatal)
    return (
      <div className="center">
        <p className="error">{fatal}</p>
        <button className="btn" onClick={() => go("/signal")}>
          처음으로
        </button>
      </div>
    );
  if (!view) return <p className="muted center">방에 들어가는 중…</p>;
  const { you, opp, result } = view;

  return (
    <div className="play duel">
      <div className="play-head">
        <h1 className="title small">
          방 <span className="mono">{code}</span>
        </h1>
        <span className="muted">{phase === "play" ? `${view.round}번째 차례` : ""}</span>
      </div>

      <div className="versus">
        <span>
          <b>{you.name}</b>
        </span>
        <span className="muted">vs</span>
        <span>
          {opp ? (
            <>
              <b>{opp.name}</b> <i className={`online${opp.online ? " on" : ""}`} title={opp.online ? "접속 중" : "연결 끊김"} />
            </>
          ) : (
            <span className="muted">기다리는 중</span>
          )}
        </span>
      </div>

      {phase === "waiting" ? (
        <div className="waiting">
          <p className="code mono">{code}</p>
          <p className="muted">상대에게 코드나 링크를 보내 주세요. 들어오면 바로 시작합니다.</p>
          <button className="btn" onClick={() => void copy()}>
            {copied ? "복사했습니다" : "링크 복사"}
          </button>
        </div>
      ) : null}

      {phase === "setup" ? (
        <div className="setup">
          {you.secret ? (
            <>
              <p className="muted">내 비밀 수식</p>
              <Row chars={you.secret} />
              <p className="muted">{opp?.ready ? "곧 시작합니다" : "상대가 수식을 정하는 중…"}</p>
            </>
          ) : (
            <>
              <p>
                상대가 맞힐 <b>참인 수식</b>을 9칸으로 정하세요.
              </p>
              <Row chars={entry.value} active />
              <p className="muted small">{hint(entry.value)}</p>
            </>
          )}
        </div>
      ) : null}

      {phase === "play" || phase === "over" ? (
        <div className="boards">
          <div>
            <p className="board-title">내 추측</p>
            <div className="board">
              {you.guesses.map((g, i) => (
                <Row key={i} chars={g.guess} signals={g.signals} />
              ))}
              {phase === "play" ? <Row chars={you.pending ?? entry.value} active={!you.pending} /> : null}
            </div>
            {phase === "play" && you.pending ? <p className="muted small">냈습니다. 상대를 기다리는 중…</p> : null}
          </div>
          <div className="opp-board">
            <p className="board-title">{opp?.name ?? "상대"}의 추측</p>
            <div className="board">
              {opp?.guesses.map((g, i) => (
                <Row key={i} signals={g.signals} small />
              ))}
            </div>
            {phase === "play" ? <p className="muted small">{opp?.submitted ? "상대는 냈습니다" : "상대가 생각 중…"}</p> : null}
            {you.secret ? (
              <>
                <p className="board-title">내 비밀 수식</p>
                <Row chars={you.secret} small />
              </>
            ) : null}
          </div>
        </div>
      ) : null}

      {result ? (
        <div className="result">
          <p className={`banner ${result.outcome}`}>{result.outcome === "win" ? "이겼습니다" : result.outcome === "lose" ? "졌습니다" : "무승부"}</p>
          <p className="muted">{result.outcome === "lose" && result.reason === "solved" ? "상대가 먼저 맞혔습니다" : REASON[result.reason]}</p>
          {result.oppSecret ? (
            <>
              <p className="board-title">상대의 수식</p>
              <Row chars={result.oppSecret} signals={Array(LENGTH).fill("g")} />
            </>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}

      {setup || playing ? <Keypad known={phase === "play" ? knownKeys(you.guesses) : undefined} onKey={entry.press} /> : null}

      <div className="row-actions">
        {phase === "over" && opp ? (
          <button className="btn primary" disabled={you.rematch} onClick={() => void act("rematch")}>
            {you.rematch ? (opp.rematch ? "시작합니다" : "상대를 기다리는 중") : opp.rematch ? "상대가 한 판 더 원합니다" : "한 판 더"}
          </button>
        ) : null}
        <button className="btn ghost" onClick={() => void leave()}>
          {phase === "over" || phase === "waiting" ? "나가기" : "기권하고 나가기"}
        </button>
      </div>
    </div>
  );
}
