import { useEffect, useState } from "react";
import * as B from "../shared/boxes";
import type { Go } from "./App";
import { coin, ModeMenu, PassScreen, seatNames, type Mode } from "./Local";

const PLACE_SECONDS = 5 * 60;

/** 상자 하나. 숫자를 보여 줄지(hidden이면 색만) 고릅니다 */
function Box({ index, num, show, used, onClick, selected }: { index: number; num?: number; show?: boolean; used?: boolean; onClick?: () => void; selected?: boolean }) {
  const color = B.COLORS[index]!;
  const label = `${B.COLOR_NAME[color]} 상자${show && num !== undefined ? ` ${num}` : ""}${used ? ", 낸 상자" : ""}`;
  const cls = `box c-${color}${used ? " used" : ""}${selected ? " selected" : ""}`;
  const inner = show && num !== undefined ? num : "";
  return onClick ? (
    <button type="button" className={cls} onClick={onClick} aria-label={label}>
      {inner}
    </button>
  ) : (
    <span className={cls} aria-label={label}>
      {inner}
    </span>
  );
}

/** 배치: 큐브 7개를 고르면 오름차순으로 상자에 들어갑니다. 5분이 지나면 무작위로 채웁니다 */
function Placement({ name, rules, onDone }: { name: string; rules: B.Rules; onDone: (nums: number[]) => void }) {
  const [picked, setPicked] = useState<number[]>([]);
  const [left, setLeft] = useState(PLACE_SECONDS);
  const nums = B.arrange(picked);
  const check = B.checkArrangement([...nums, ...Array(B.BOXES - nums.length).fill(null)], rules);
  const sum = nums.reduce((a, b) => a + b, 0);

  useEffect(() => {
    const t = setInterval(() => setLeft((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (left > 0) return;
    onDone(check.ok ? nums : B.randomArrangement(rules));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  const count = (d: number) => picked.filter((x) => x === d).length;
  return (
    <div className="play">
      <div className="play-head">
        <h1 className="title small">{name}의 배치</h1>
        <span className={`mono${left <= 30 ? " error" : " muted"}`}>
          {Math.floor(Math.max(0, left) / 60)}:{String(Math.max(0, left) % 60).padStart(2, "0")}
        </span>
      </div>
      <p className="muted small">큐브 7개를 고르세요. 왼쪽부터 오름차순으로 들어갑니다. 상자를 누르면 큐브를 뺍니다.</p>
      <div className="boxes">
        {Array.from({ length: B.BOXES }, (_, i) => (
          <Box key={i} index={i} num={nums[i]} show onClick={nums[i] === undefined ? undefined : () => setPicked((p) => p.filter((_, j) => j !== p.indexOf(nums[i]!)))} />
        ))}
      </div>
      <div className="cubes" aria-label="숫자 큐브">
        {Array.from({ length: 10 }, (_, d) => (
          <button key={d} type="button" className="cube" disabled={count(d) >= B.PER_DIGIT || picked.length >= B.BOXES} onClick={() => setPicked((p) => [...p, d])}>
            {d}
            <small>×{B.PER_DIGIT - count(d)}</small>
          </button>
        ))}
      </div>
      <p className={sum > B.MAX_SUM ? "error" : "muted"}>
        합 <b className="mono">{sum}</b> / {B.MAX_SUM}
        {picked.length === B.BOXES && !check.ok ? ` · ${check.reason}` : ""}
      </p>
      <div className="row-actions">
        <button className="btn primary" disabled={!check.ok} onClick={() => onDone(nums)}>
          이대로 숨기기
        </button>
        <button className="btn" onClick={() => setPicked(B.randomArrangement(rules))}>
          무작위
        </button>
        <button className="btn ghost" onClick={() => setPicked([])}>
          비우기
        </button>
      </div>
    </div>
  );
}

export function Boxes({ go }: { go: Go }) {
  const [mode, setMode] = useState<Mode | null>(null);
  const [rules, setRules] = useState<B.Rules>({ allowEqual: true });
  const [arr, setArr] = useState<[number[] | null, number[] | null]>([null, null]);
  const [game, setGame] = useState<B.BoxesState | null>(null);
  const [cover, setCover] = useState<B.Seat | null>(null); // 같은 기기: 이 사람에게 넘기는 화면
  const [revealing, setRevealing] = useState(false); // 라운드 결과를 보여 주는 중
  const names = seatNames(mode ?? "hot");
  const placing: B.Seat = arr[0] ? 1 : 0;

  function begin(m: Mode) {
    setMode(m);
    setArr([null, null]);
    setGame(null);
    setRevealing(false);
    setCover(m === "hot" ? 0 : null);
  }

  function placed(nums: number[]) {
    if (mode === "bot") return startDuel([nums, B.randomArrangement(rules)]);
    if (!arr[0]) {
      setArr([nums, null]);
      setCover(1);
    } else startDuel([arr[0], nums]);
  }

  function startDuel(a: [number[], number[]]) {
    const g = B.start(rules, a, coin());
    setArr(a);
    setGame(g);
    setCover(mode === "hot" ? B.toMove(g) : null);
  }

  function move(seat: B.Seat, box: number) {
    if (!game) return;
    const g = B.play(game, seat, box);
    setGame(g);
    if (g.pending === null) setRevealing(true);
    else if (mode === "hot") setCover(B.toMove(g));
  }

  function next() {
    setRevealing(false);
    if (game && !B.isOver(game) && mode === "hot") setCover(B.toMove(game));
  }

  // 봇 차례면 잠깐 뒤에 냅니다
  useEffect(() => {
    if (mode !== "bot" || !game || revealing || B.isOver(game) || B.toMove(game) !== 1) return;
    const t = setTimeout(() => move(1, B.botMove(game, 1)), 700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, game, revealing]);

  if (!mode)
    return (
      <ModeMenu
        title="상자 7개"
        lead="숫자 큐브를 숨긴 상자 7개로 겨룹니다. 상대 상자는 색만 보고, 언제 큰 숫자를 낼지 읽어야 합니다."
        onStart={begin}
        rules={
          <ul>
            <li>상자 7개의 색은 왼쪽부터 검정 · 은색 · 회색 · 흰색 · 회색 · 은색 · 검정입니다.</li>
            <li>0~9 큐브가 2개씩 있습니다. 5분 안에 상자마다 하나씩 넣습니다. 합은 30 이하, 왼쪽부터 오름차순.</li>
            <li>7라운드 동안 선이 상자 하나를 내면 상대는 그 색만 보고 상자 하나를 냅니다. 둘 다 공개해 큰 숫자가 1점입니다.</li>
            <li>비기면 점수 없이 선이 그대로, 이기면 다음 라운드 선이 됩니다. 낸 상자는 다시 못 냅니다.</li>
            <li>점수가 많은 쪽이 이기고, 같으면 배치부터 다시 합니다.</li>
          </ul>
        }
      >
        <label className="option">
          <input type="checkbox" checked={rules.allowEqual} onChange={(e) => setRules({ allowEqual: e.target.checked })} />
          같은 숫자를 연달아 넣어도 됨
        </label>
      </ModeMenu>
    );

  if (cover !== null)
    return (
      <PassScreen
        name={names[cover]}
        note={!game ? "상대가 보지 않게 상자에 큐브를 숨깁니다." : undefined}
        onReady={() => setCover(null)}
      />
    );

  if (!game) return <Placement key={placing} name={names[placing]} rules={rules} onDone={placed} />;

  const over = B.isOver(game) && !revealing;
  const res = B.result(game);
  const mover = B.toMove(game);
  // 지금 화면 앞에 있는 사람: 봇 모드는 늘 나(0), 같은 기기는 낼 차례인 사람
  const viewer: B.Seat | null = mode === "bot" ? 0 : revealing || over ? null : mover;
  const last = game.rounds.at(-1);

  const row = (seat: B.Seat) => (
    <div className="side">
      <p className="board-title">
        {names[seat]} <b className="mono">{game.scores[seat]}점</b>
        {!over && !revealing && mover === seat ? <span className="tag">낼 차례</span> : null}
      </p>
      <div className="boxes">
        {game.arrangements[seat].map((num, i) => {
          const used = game.used[seat][i]!;
          const revealed = used && !(game.pending === i && game.leader === seat); // 선이 막 낸 상자는 색만
          const mine = viewer === seat;
          const canPlay = mine && !used && !over && !revealing && mover === seat;
          return <Box key={i} index={i} num={num} show={revealed || mine || over} used={used && !over} selected={game.pending === i && game.leader === seat} onClick={canPlay ? () => move(seat, i) : undefined} />;
        })}
      </div>
    </div>
  );

  return (
    <div className="play">
      <div className="play-head">
        <h1 className="title small">상자 7개</h1>
        <span className="muted">{Math.min(game.rounds.length + 1, B.BOXES)} / 7 라운드</span>
      </div>
      {row(1)}
      {row(0)}

      {!over && !revealing ? (
        <p className="status">
          {game.pending === null
            ? `${names[mover]}이(가) 선입니다. 상자 하나를 내세요.`
            : `${names[game.leader]}이(가) ${B.COLOR_NAME[B.COLORS[game.pending]!]} 상자를 냈습니다. ${names[mover]}의 차례입니다.`}
          {mode === "bot" && mover === 1 ? " (봇이 생각 중…)" : ""}
        </p>
      ) : null}

      {revealing && last ? (
        <div className="result">
          <p className="banner draw">
            {B.COLOR_NAME[B.COLORS[last.boxes[0]]!]} {last.nums[0]} : {last.nums[1]} {B.COLOR_NAME[B.COLORS[last.boxes[1]]!]}
          </p>
          <p>{last.winner === null ? "비겼습니다. 점수 없이 선이 그대로입니다." : `${names[last.winner]} 1점! 다음 라운드 선이 됩니다.`}</p>
          <div className="row-actions">
            <button className="btn primary" autoFocus onClick={next}>
              {B.isOver(game) ? "결과 보기" : "다음 라운드"}
            </button>
          </div>
        </div>
      ) : null}

      {over ? (
        <div className="result">
          <p className={`banner ${res === "tie" ? "draw" : mode === "bot" ? (res === 0 ? "win" : "lose") : "win"}`}>
            {res === "tie" ? `${game.scores[0]} : ${game.scores[1]} 동점` : `${names[res as B.Seat]} 승리 ${game.scores[0]} : ${game.scores[1]}`}
          </p>
          {res === "tie" ? <p className="muted">동점이면 배치부터 다시 겨룹니다.</p> : null}
          <div className="row-actions">
            <button className="btn primary" onClick={() => begin(mode)}>
              {res === "tie" ? "배치부터 다시" : "한 판 더"}
            </button>
            <button className="btn ghost" onClick={() => setMode(null)}>
              모드 고르기
            </button>
          </div>
        </div>
      ) : null}

      <table className="log">
        <caption className="board-title">라운드 기록</caption>
        <thead>
          <tr>
            <th>#</th>
            <th>선</th>
            <th>{names[0]}</th>
            <th>{names[1]}</th>
            <th>점수</th>
          </tr>
        </thead>
        <tbody>
          {game.rounds.map((r, k) => (
            <tr key={k}>
              <td className="mono">{k + 1}</td>
              <td>{names[r.leader]}</td>
              {([0, 1] as const).map((s) => (
                <td key={s} className={r.winner === s ? "won" : ""}>
                  <i className={`chip c-${B.COLORS[r.boxes[s]]}`} /> <span className="mono">{r.nums[s]}</span>
                </td>
              ))}
              <td>{r.winner === null ? "비김" : names[r.winner]}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="row-actions">
        <button className="btn ghost small" onClick={() => go("/")}>
          게임 목록
        </button>
      </div>
    </div>
  );
}
