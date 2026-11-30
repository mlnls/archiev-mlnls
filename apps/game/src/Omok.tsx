import { useEffect, useState } from "react";
import * as O from "../shared/omok";
import type { Go } from "./App";
import { coin, ModeMenu, PassScreen, seatNames, type Mode } from "./Local";

const STONE = ["흑", "백"] as const;

function Board({ g, picked, onCell, lastCells }: { g: O.OmokState; picked: number[]; onCell?: (i: number) => void; lastCells: number[] }) {
  const five = new Set(g.fives);
  const line = new Set(g.line ?? picked);
  return (
    <div className="omok" role="grid" aria-label="13×13 판">
      {g.board.map((v, i) => {
        const cls = `pt${v === 0 ? " s0" : v === 1 ? " s1" : ""}${line.has(i) ? " pick" : ""}${lastCells.includes(i) ? " last" : ""}${five.has(i) ? " five" : ""}`;
        const label = `${Math.floor(i / O.N) + 1}행 ${(i % O.N) + 1}열${v === -1 ? "" : `, ${STONE[v as O.Seat]}`}`;
        return onCell && v === O.EMPTY ? (
          <button key={i} type="button" className={cls} onClick={() => onCell(i)} aria-label={label} aria-pressed={line.has(i)} />
        ) : (
          <span key={i} className={cls} aria-label={label} />
        );
      })}
    </div>
  );
}

/** 세 칸에 몰래 겁니다. 내 남은 점수는 이 화면에서만 보입니다 */
function BetForm({ name, budget, cells, onBet }: { name: string; budget: number; cells: number[]; onBet: (b: number[]) => void }) {
  const [bets, setBets] = useState([1, 1, 1]);
  const sum = bets.reduce((a, b) => a + b, 0);
  const check = O.checkBets(bets, budget);
  const pos = (i: number) => `${Math.floor(i / O.N) + 1}-${(i % O.N) + 1}`;
  return (
    <div className="bet">
      <p className="board-title">
        {name}의 입찰 · 쓸 수 있는 점수 <b className="mono">{budget}</b> · 남길 점수 <b className="mono">{budget - sum}</b>(절반 이월)
      </p>
      <div className="bet-cells">
        {cells.map((c, k) => (
          <label key={c} className="bet-cell">
            <span className="muted small">칸 {k + 1} ({pos(c)})</span>
            <span className="stepper">
              <button type="button" className="btn small" onClick={() => setBets((b) => b.map((x, j) => (j === k ? Math.max(1, x - 1) : x)))} aria-label="1 내리기">
                −
              </button>
              <input
                className="mono"
                inputMode="numeric"
                value={bets[k]}
                onChange={(e) => setBets((b) => b.map((x, j) => (j === k ? Math.max(0, Number(e.target.value.replace(/\D/g, "")) || 0) : x)))}
              />
              <button type="button" className="btn small" onClick={() => setBets((b) => b.map((x, j) => (j === k ? x + 1 : x)))} aria-label="1 올리기">
                +
              </button>
            </span>
          </label>
        ))}
      </div>
      {!check.ok ? <p className="error small">{check.reason}</p> : null}
      <button className="btn primary" disabled={!check.ok} onClick={() => onBet(bets)}>
        몰래 걸기
      </button>
    </div>
  );
}

export function Omok({ go }: { go: Go }) {
  const [mode, setMode] = useState<Mode | null>(null);
  const [game, setGame] = useState<O.OmokState | null>(null);
  const [picked, setPicked] = useState<number[]>([]);
  const [cover, setCover] = useState<O.Seat | null>(null);
  const [betting, setBetting] = useState<O.Seat | null>(null); // 같은 기기: 지금 걸고 있는 사람
  const [showResult, setShowResult] = useState(false);
  const names = seatNames(mode ?? "hot");

  function begin(m: Mode) {
    setMode(m);
    setGame(O.start(coin()));
    setPicked([]);
    setCover(null);
    setBetting(null);
    setShowResult(false);
  }

  function chooseLine(g: O.OmokState, cells: number[]) {
    let next = O.choose(g, cells);
    setPicked([]);
    if (mode === "bot") {
      next = O.bet(next, 1, O.botBet(next, 1));
      setGame(next);
      setBetting(0);
    } else {
      setGame(next);
      // 고른 사람부터 몰래 겁니다
      setCover(next.chooser);
      setBetting(next.chooser);
    }
  }

  function placeBet(seat: O.Seat, amounts: number[]) {
    if (!game) return;
    const next = O.bet(game, seat, amounts);
    setGame(next);
    if (next.line) {
      // 아직 한 사람이 남았습니다
      const rest = O.other(seat);
      setBetting(rest);
      if (mode === "hot") setCover(rest);
    } else {
      setBetting(null);
      setShowResult(true);
    }
  }

  // 봇이 고를 차례면 잠깐 뒤에 고릅니다
  useEffect(() => {
    if (mode !== "bot" || !game || game.line || game.winner !== null || showResult || game.chooser !== 1) return;
    const t = setTimeout(() => chooseLine(game, O.botChoose(game, 1)), 700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, game, showResult]);

  if (!mode || !game)
    return (
      <ModeMenu
        title="입찰 오목"
        lead="돌을 그냥 두지 못합니다. 고른 세 칸에 몰래 점수를 걸어 이긴 칸에만 돌을 놓습니다."
        onStart={begin}
        rules={
          <ul>
            <li>13×13 판. 라운드마다 각자 10점을 받고, 안 쓴 점수의 절반(내림)이 다음 라운드로 넘어갑니다.</li>
            <li>고르는 사람(라운드마다 번갈아)이 가로 · 세로 · 대각선으로 이어진 빈칸 3개를 고릅니다.</li>
            <li>두 사람이 세 칸에 1점 이상씩 몰래 겁니다. 칸마다 더 많이 건 쪽이 돌을 놓고, 같으면 고르지 않은 쪽이 놓습니다. 건 점수는 사라집니다.</li>
            <li>남은 점수와 건 점수는 상대에게 보이지 않습니다. 결과는 칸마다 누가 가져갔는지만 공개됩니다.</li>
            <li>정확히 5목을 먼저 만들면 이깁니다(6목 이상은 인정 안 함). 같은 라운드에 둘 다 5목이면 개수가 많은 쪽, 같으면 고르지 않은 쪽이 이깁니다.</li>
          </ul>
        }
      />
    );

  if (cover !== null) return <PassScreen name={names[cover]} note="상대가 보지 않게 몰래 점수를 겁니다." onReady={() => setCover(null)} />;

  const last = game.rounds.at(-1);
  const choosing = !game.line && game.winner === null && !showResult;
  const humanChooses = choosing && (mode === "hot" || game.chooser === 0);
  const pickValid = picked.length === 3 && O.isLine(game.board, picked);
  const toggle = (i: number) => setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : p.length < 3 ? [...p, i] : p));

  return (
    <div className="play">
      <div className="play-head">
        <h1 className="title small">입찰 오목</h1>
        <span className="muted">{game.rounds.length + (game.winner === null ? 1 : 0)}라운드</span>
      </div>
      <div className="versus">
        <span>
          <i className="stone s0" /> {names[0]}
        </span>
        <span className="muted">vs</span>
        <span>
          <i className="stone s1" /> {names[1]}
        </span>
        {mode === "bot" ? <span className="muted small">내 점수 {game.budgets[0]}</span> : null}
      </div>

      <Board g={game} picked={picked} onCell={humanChooses ? toggle : undefined} lastCells={showResult || game.winner !== null ? (last?.cells ?? []) : []} />

      {humanChooses ? (
        <div className="status">
          <p>
            <b>{names[game.chooser]}</b>이(가) 고를 차례입니다. 한 줄로 이어진 빈칸 3개를 누르세요.
          </p>
          <div className="row-actions">
            <button className="btn primary" disabled={!pickValid} onClick={() => chooseLine(game, picked)}>
              이 세 칸으로
            </button>
            {picked.length ? (
              <button className="btn ghost" onClick={() => setPicked([])}>
                다시 고르기
              </button>
            ) : null}
          </div>
          {picked.length === 3 && !pickValid ? <p className="error small">세 칸이 한 줄로 붙어 있어야 합니다</p> : null}
        </div>
      ) : null}
      {choosing && !humanChooses ? <p className="status muted">봇이 칸을 고르는 중…</p> : null}

      {game.line && betting !== null ? <BetForm key={`${game.rounds.length}-${betting}`} name={names[betting]} budget={game.budgets[betting]} cells={game.line} onBet={(b) => placeBet(betting, b)} /> : null}

      {showResult && last ? (
        <div className="result">
          <p className="board-title">{game.rounds.length}라운드 결과 (고른 사람: {names[last.chooser]})</p>
          <p className="won-cells">
            {last.winners.map((w, k) => (
              <span key={k}>
                칸 {k + 1} <i className={`stone s${w}`} /> {names[w]}
              </span>
            ))}
          </p>
          {game.winner === null ? (
            <div className="row-actions">
              <button className="btn primary" autoFocus onClick={() => setShowResult(false)}>
                다음 라운드
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {game.winner !== null ? (
        <div className="result">
          <p className={`banner ${game.winner === "draw" ? "draw" : mode === "bot" && game.winner === 1 ? "lose" : "win"}`}>
            {game.winner === "draw" ? "무승부 (둘 곳이 없습니다)" : `${names[game.winner]} 승리`}
          </p>
          <div className="row-actions">
            <button className="btn primary" onClick={() => begin(mode)}>
              한 판 더
            </button>
            <button className="btn ghost" onClick={() => setMode(null)}>
              모드 고르기
            </button>
          </div>
        </div>
      ) : null}

      <details className="rules">
        <summary>라운드 기록 ({game.rounds.length})</summary>
        <ol className="omok-log">
          {game.rounds.map((r, k) => (
            <li key={k}>
              {names[r.chooser]} 고름 ·{" "}
              {r.winners.map((w, j) => (
                <i key={j} className={`stone s${w}`} />
              ))}
            </li>
          ))}
        </ol>
      </details>

      <div className="row-actions">
        <button className="btn ghost small" onClick={() => go("/")}>
          게임 목록
        </button>
      </div>
    </div>
  );
}
