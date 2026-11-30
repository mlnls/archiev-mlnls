import { useCallback, useEffect, useRef, useState } from "react";
import { LENGTH } from "../shared/rules";
import { api, ApiError, errorText, type SoloView } from "./api";
import type { Go } from "./App";
import { Keypad, knownKeys, Row, useEntry } from "./Board";

const KEY = "signal-solo";

/** 컴퓨터가 정한 참인 수식을 맞히는 연습. 새로고침해도 이어서 할 수 있게 판 번호를 기억합니다 */
export function Solo({ go }: { go: Go }) {
  const [game, setGame] = useState<SoloView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  const fresh = useCallback(async () => {
    setError(null);
    const g = await api<SoloView>("/solo", { json: {} });
    sessionStorage.setItem(KEY, g.id);
    setGame(g);
  }, []);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const id = sessionStorage.getItem(KEY);
    (id ? api<SoloView>(`/solo/${id}`) : Promise.reject(new ApiError(404, "")))
      .then((g) => (g.done ? fresh() : setGame(g)))
      .catch(() => fresh().catch((e) => setError(errorText(e))));
  }, [fresh]);

  const submit = useCallback(
    async (guess: string) => {
      if (!game) return;
      setError(null);
      entry.setValue("");
      try {
        setGame(await api<SoloView>(`/solo/${game.id}/guess`, { json: { guess } }));
      } catch (e) {
        entry.setValue(guess);
        setError(errorText(e));
      }
    },
    // entry는 아래에서 만들어지므로 game만 봅니다
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [game],
  );
  const entry = useEntry(submit, !!game && !game.done);

  async function giveUp() {
    if (game && confirm("포기하고 정답을 볼까요?")) setGame(await api<SoloView>(`/solo/${game.id}/giveup`, { json: {} }));
  }

  if (!game) return <p className="muted center">{error ?? "컴퓨터가 수식을 고르는 중…"}</p>;
  return (
    <div className="play">
      <div className="play-head">
        <h1 className="title small">혼자 연습</h1>
        <span className="muted">추측 {game.guesses.length}번</span>
      </div>
      <div className="board">
        {game.guesses.map((g, i) => (
          <Row key={i} chars={g.guess} signals={g.signals} />
        ))}
        {game.done ? null : <Row chars={entry.value} active />}
      </div>
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      {game.done ? (
        <div className="result">
          <p className={`banner ${game.done === "solved" ? "win" : "lose"}`}>{game.done === "solved" ? `${game.guesses.length}번 만에 맞혔습니다` : "정답은"}</p>
          <Row chars={game.answer ?? ""} signals={Array(LENGTH).fill("g")} />
          <div className="row-actions">
            <button className="btn primary" onClick={() => void fresh()}>
              새 판
            </button>
            <button className="btn ghost" onClick={() => go("/signal")}>
              처음으로
            </button>
          </div>
        </div>
      ) : (
        <>
          <Keypad known={knownKeys(game.guesses)} onKey={entry.press} />
          <div className="row-actions">
            <button className="btn ghost small" onClick={() => void giveUp()}>
              포기하고 정답 보기
            </button>
          </div>
        </>
      )}
    </div>
  );
}
