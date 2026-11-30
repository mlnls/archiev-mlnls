// 입찰 오목: 고른 사람이 한 줄로 이어진 빈칸 3개를 정하면, 둘이 몰래 점수를 걸어 칸마다 더 많이 건 쪽이 돌을 놓습니다.
// 정확히 5목(6목 이상은 인정 안 함)을 먼저 만들면 이깁니다. 화면 없는 순수 함수들입니다.

export const N = 13;
export const PER_ROUND = 10;
export type Seat = 0 | 1;
export const EMPTY = -1;
const DIRS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
] as const;

export type OmokRound = { chooser: Seat; cells: number[]; winners: Seat[] };
export type OmokState = {
  board: number[]; // 칸마다 -1(빈칸), 0, 1
  chooser: Seat;
  budgets: [number, number]; // 이번 라운드에 쓸 수 있는 점수(10 + 이월)
  line: number[] | null; // 고른 세 칸
  bets: [number[] | null, number[] | null];
  rounds: OmokRound[];
  winner: Seat | "draw" | null;
  fives: number[]; // 이긴 5목의 칸(표시용)
};

export const other = (s: Seat): Seat => (s === 0 ? 1 : 0);
const rc = (i: number) => [Math.floor(i / N), i % N] as const;
const at = (r: number, c: number) => (r >= 0 && r < N && c >= 0 && c < N ? r * N + c : -1);

export function start(firstChooser: Seat): OmokState {
  return { board: Array(N * N).fill(EMPTY), chooser: firstChooser, budgets: [PER_ROUND, PER_ROUND], line: null, bets: [null, null], rounds: [], winner: null, fives: [] };
}

/** 세 칸이 가로·세로·대각선으로 붙어 있고 모두 빈칸인지 */
export function isLine(board: readonly number[], cells: readonly number[]): boolean {
  if (cells.length !== 3 || new Set(cells).size !== 3) return false;
  if (cells.some((i) => i < 0 || i >= N * N || board[i] !== EMPTY)) return false;
  const pts = cells.map(rc).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return DIRS.some(([dr, dc]) => {
    // 정렬 기준과 방향이 맞도록 (1,-1) 방향은 행 기준으로 정렬된 순서와 같습니다
    const [r0, c0] = pts[0]!;
    return pts.every(([r, c], k) => r === r0 + dr * k && c === c0 + dc * k);
  });
}

/** 놓을 수 있는 세 칸 줄을 모두 찾습니다 */
export function allLines(board: readonly number[]): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < N * N; i++) {
    const [r, c] = rc(i);
    for (const [dr, dc] of DIRS) {
      const cells = [0, 1, 2].map((k) => at(r + dr * k, c + dc * k));
      if (cells.every((x) => x >= 0 && board[x] === EMPTY)) out.push(cells);
    }
  }
  return out;
}

/** 그 사람의 "정확히 5개"짜리 줄들. 6개 이상 이어진 줄은 세지 않습니다 */
export function fives(board: readonly number[], seat: Seat): number[][] {
  const out: number[][] = [];
  for (const [dr, dc] of DIRS) {
    for (let i = 0; i < N * N; i++) {
      const [r, c] = rc(i);
      if (board[i] !== seat) continue;
      const prev = at(r - dr, c - dc);
      if (prev >= 0 && board[prev] === seat) continue; // 줄의 시작에서만 셉니다
      const run: number[] = [];
      for (let k = 0; ; k++) {
        const j = at(r + dr * k, c + dc * k);
        if (j < 0 || board[j] !== seat) break;
        run.push(j);
      }
      if (run.length === 5) out.push(run);
    }
  }
  return out;
}

export function choose(g: OmokState, cells: number[]): OmokState {
  if (g.winner !== null || g.line) throw new Error("지금은 칸을 고를 때가 아닙니다");
  if (!isLine(g.board, cells)) throw new Error("한 줄로 이어진 빈칸 3개를 골라 주세요");
  return { ...g, line: [...cells] };
}

export type Check = { ok: true } | { ok: false; reason: string };
export function checkBets(bets: readonly number[], budget: number): Check {
  if (bets.length !== 3 || bets.some((b) => !Number.isInteger(b) || b < 1)) return { ok: false, reason: "세 칸에 1점 이상씩 걸어 주세요" };
  const sum = bets.reduce((a, b) => a + b, 0);
  if (sum > budget) return { ok: false, reason: `${budget}점까지 걸 수 있습니다 (지금 ${sum}점)` };
  return { ok: true };
}

/** 한 사람이 겁니다. 둘 다 걸면 칸마다 판정하고 돌을 놓은 뒤 승패를 보고 다음 라운드로 넘깁니다 */
export function bet(g: OmokState, seat: Seat, amounts: number[]): OmokState {
  if (!g.line || g.winner !== null) throw new Error("지금은 걸 때가 아닙니다");
  if (g.bets[seat]) throw new Error("이미 걸었습니다");
  const check = checkBets(amounts, g.budgets[seat]);
  if (!check.ok) throw new Error(check.reason);
  const bets: [number[] | null, number[] | null] = [...g.bets];
  bets[seat] = [...amounts];
  if (!bets[0] || !bets[1]) return { ...g, bets };

  const line = g.line;
  const board = [...g.board];
  // 칸마다 더 많이 건 쪽, 같으면 고르지 않은 쪽
  const winners = line.map((cell, k): Seat => {
    const a = bets[0]![k]!;
    const b = bets[1]![k]!;
    const w: Seat = a === b ? other(g.chooser) : a > b ? 0 : 1;
    board[cell] = w;
    return w;
  });
  // 건 점수는 사라지고, 안 쓴 점수의 절반(내림)만 다음 라운드로
  const carry = ([0, 1] as const).map((s) => Math.floor((g.budgets[s] - bets[s]!.reduce((x, y) => x + y, 0)) / 2));
  const f = [fives(board, 0), fives(board, 1)] as const;
  let winner: OmokState["winner"] = null;
  if (f[0].length || f[1].length) {
    winner = f[0].length === f[1].length ? other(g.chooser) : f[0].length > f[1].length ? 0 : 1;
  } else if (!allLines(board).length) winner = "draw";
  return {
    board,
    chooser: other(g.chooser),
    budgets: [PER_ROUND + carry[0]!, PER_ROUND + carry[1]!],
    line: null,
    bets: [null, null],
    rounds: [...g.rounds, { chooser: g.chooser, cells: line, winners }],
    winner,
    fives: winner === 0 || winner === 1 ? f[winner].flat() : [],
  };
}

// ---------- 봇 ----------

/** 그 칸에 seat의 돌을 놓았을 때 얼마나 좋은지. 정확히 5목이면 아주 크고, 열린 4·3에 점수를 줍니다 */
export function cellValue(board: readonly number[], cell: number, seat: Seat): number {
  if (board[cell] !== EMPTY) return 0;
  const [r, c] = rc(cell);
  let score = 0;
  for (const [dr, dc] of DIRS) {
    let len = 1;
    let open = 0;
    for (const sign of [1, -1]) {
      let k = 1;
      for (;;) {
        const j = at(r + dr * k * sign, c + dc * k * sign);
        if (j < 0 || board[j] !== seat) {
          if (j >= 0 && board[j] === EMPTY) open++;
          break;
        }
        len++;
        k++;
      }
    }
    if (len === 5) score += 100_000;
    else if (len > 5) score += 0; // 6목 이상은 인정되지 않습니다
    else if (len === 4) score += open === 2 ? 5_000 : open === 1 ? 800 : 0;
    else if (len === 3) score += open === 2 ? 400 : open === 1 ? 60 : 0;
    else if (len === 2) score += open === 2 ? 30 : open === 1 ? 8 : 0;
    else score += open;
  }
  // 가운데에 가까울수록 조금 더
  return score + (6 - Math.max(Math.abs(r - 6), Math.abs(c - 6))) * 0.5;
}

/** 다툴 가치: 내게 좋은 정도 + 상대에게 좋은 정도(막아야 하므로) */
const stake = (board: readonly number[], cell: number, me: Seat) => cellValue(board, cell, me) + 0.9 * cellValue(board, cell, other(me));

export function botChoose(g: OmokState, me: Seat, rand: () => number = Math.random): number[] {
  const lines = allLines(g.board);
  // 고른 사람은 비기면 지므로, 상대의 큰 위협보다 내 쪽 가치가 큰 줄을 고릅니다
  const scored = lines.map((cells) => ({
    cells,
    v: cells.reduce((a, x) => a + cellValue(g.board, x, me) - 0.5 * cellValue(g.board, x, other(me)), 0) + rand() * 3,
  }));
  scored.sort((a, b) => b.v - a.v);
  return scored[Math.floor(rand() * Math.min(3, scored.length))]!.cells;
}

export function botBet(g: OmokState, me: Seat, rand: () => number = Math.random): number[] {
  const line = g.line!;
  const budget = g.budgets[me];
  const values = line.map((x) => stake(g.board, x, me));
  const top = Math.max(...values);
  // 이기거나 막아야 하는 칸이 있으면 거의 다 쓰고, 아니면 일부를 남겨 다음 라운드로 넘깁니다
  const spend = top >= 4_000 ? budget : Math.max(3, Math.min(budget, Math.round(budget * (0.45 + rand() * 0.35))));
  const bets: [number, number, number] = [1, 1, 1];
  let left = spend - 3;
  const total = values.reduce((a, b) => a + b, 0) || 1;
  line.forEach((_, k) => {
    const add = Math.floor((left * values[k]!) / total);
    bets[k as 0 | 1 | 2] += add;
  });
  left = spend - bets.reduce((a, b) => a + b, 0);
  // 나머지는 가장 중요한 칸에
  bets[values.indexOf(top) as 0 | 1 | 2] += left;
  return bets;
}
