// 상자 대결: 상자 7개에 숫자 큐브를 하나씩 숨기고, 색만 보고 하나씩 내서 큰 숫자가 1점.
// 화면 없이 상태만 다루는 순수 함수들입니다(같은 기기 모드와 봇 모드가 함께 씁니다).

export const COLORS = ["black", "silver", "gray", "white", "gray", "silver", "black"] as const;
export type Color = (typeof COLORS)[number];
export const COLOR_NAME: Record<Color, string> = { black: "검정", silver: "은색", gray: "회색", white: "흰색" };
export const BOXES = 7;
export const MAX_SUM = 30;
export const PER_DIGIT = 2; // 0~9 큐브가 2개씩
export type Rules = { allowEqual: boolean };
export type Seat = 0 | 1;

export type Check = { ok: true } | { ok: false; reason: string };

/** 배치 규칙: 7칸 모두, 숫자마다 2개까지, 합 30 이하, 왼쪽부터 오름차순(같은 숫자 연속은 설정) */
export function checkArrangement(nums: readonly (number | null)[], rules: Rules): Check {
  if (nums.length !== BOXES || nums.some((n) => n === null)) return { ok: false, reason: "상자 7개를 모두 채워 주세요" };
  const xs = nums as number[];
  if (xs.some((n) => !Number.isInteger(n) || n < 0 || n > 9)) return { ok: false, reason: "0~9만 넣을 수 있습니다" };
  for (let d = 0; d <= 9; d++) if (xs.filter((n) => n === d).length > PER_DIGIT) return { ok: false, reason: `${d} 큐브는 ${PER_DIGIT}개뿐입니다` };
  const sum = xs.reduce((a, b) => a + b, 0);
  if (sum > MAX_SUM) return { ok: false, reason: `합이 ${sum}입니다. ${MAX_SUM} 이하로 맞춰 주세요` };
  for (let i = 1; i < BOXES; i++) {
    if (xs[i]! < xs[i - 1]!) return { ok: false, reason: "왼쪽부터 오름차순이어야 합니다" };
    if (!rules.allowEqual && xs[i] === xs[i - 1]) return { ok: false, reason: "같은 숫자를 연달아 둘 수 없는 설정입니다" };
  }
  return { ok: true };
}

/** 고른 큐브들을 오름차순으로 상자에 넣습니다. 규칙상 배치는 항상 정렬된 모양이라 고르기만 하면 됩니다 */
export const arrange = (picked: readonly number[]) => [...picked].sort((a, b) => a - b);

export function randomArrangement(rules: Rules, rand: () => number = Math.random): number[] {
  const pool = Array.from({ length: 10 * PER_DIGIT }, (_, i) => i % 10);
  for (;;) {
    const bag = [...pool];
    const pick: number[] = [];
    for (let i = 0; i < BOXES; i++) pick.push(bag.splice(Math.floor(rand() * bag.length), 1)[0]!);
    const xs = arrange(pick);
    if (checkArrangement(xs, rules).ok) return xs;
  }
}

export type Round = { leader: Seat; boxes: [number, number]; nums: [number, number]; winner: Seat | null };
export type BoxesState = {
  rules: Rules;
  arrangements: [number[], number[]];
  used: [boolean[], boolean[]];
  leader: Seat;
  /** 선이 낸 상자(상대에게는 색만 보임). 아직 안 냈으면 null */
  pending: number | null;
  rounds: Round[];
  scores: [number, number];
};

export function start(rules: Rules, arrangements: [number[], number[]], firstLeader: Seat): BoxesState {
  return { rules, arrangements, used: [Array(BOXES).fill(false), Array(BOXES).fill(false)], leader: firstLeader, pending: null, rounds: [], scores: [0, 0] };
}

export const other = (s: Seat): Seat => (s === 0 ? 1 : 0);
export const isOver = (g: BoxesState) => g.rounds.length >= BOXES;
/** 지금 상자를 낼 사람 */
export const toMove = (g: BoxesState): Seat => (g.pending === null ? g.leader : other(g.leader));
export const remaining = (g: BoxesState, seat: Seat) => g.used[seat].flatMap((u, i) => (u ? [] : [i]));

/** 상자 하나를 냅니다. 선이 내면 대기, 상대까지 내면 공개하고 점수와 다음 선을 정합니다 */
export function play(g: BoxesState, seat: Seat, box: number): BoxesState {
  if (isOver(g)) throw new Error("이미 끝난 대결입니다");
  if (seat !== toMove(g)) throw new Error("차례가 아닙니다");
  if (g.used[seat][box] !== false) throw new Error("이미 낸 상자입니다");
  const used: [boolean[], boolean[]] = [[...g.used[0]], [...g.used[1]]];
  used[seat][box] = true;
  if (g.pending === null) return { ...g, used, pending: box };
  const boxes: [number, number] = seat === 0 ? [box, g.pending] : [g.pending, box];
  const nums: [number, number] = [g.arrangements[0][boxes[0]]!, g.arrangements[1][boxes[1]]!];
  // 큰 숫자가 1점. 비기면 점수 없이 선 유지, 이긴 사람이 다음 선
  const winner: Seat | null = nums[0] === nums[1] ? null : nums[0] > nums[1] ? 0 : 1;
  const scores: [number, number] = [...g.scores];
  if (winner !== null) scores[winner]++;
  return { ...g, used, pending: null, scores, leader: winner ?? g.leader, rounds: [...g.rounds, { leader: g.leader, boxes, nums, winner }] };
}

/** 끝났으면 이긴 자리, 동점이면 "tie"(배치부터 다시), 진행 중이면 null */
export function result(g: BoxesState): Seat | "tie" | null {
  if (!isOver(g)) return null;
  return g.scores[0] === g.scores[1] ? "tie" : g.scores[0] > g.scores[1] ? 0 : 1;
}

// ---------- 봇 ----------

/** 상자 자리마다 보통 들어가는 숫자(무작위 배치 평균). 봇이 색으로 상대 숫자를 짐작할 때 씁니다 */
const MEAN = (() => {
  let seed = 12345;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const sum = Array(BOXES).fill(0);
  const n = 3000;
  for (let i = 0; i < n; i++) randomArrangement({ allowEqual: true }, rand).forEach((v, k) => (sum[k] += v));
  return sum.map((s) => s / n);
})();

/** 상대가 낸 상자의 색과 상대에게 남은 상자로, 같은 색 상자 중 어느 것인지 평균내 짐작합니다 */
export function guessOpponent(g: BoxesState, me: Seat): number {
  const opp = other(me);
  const color = COLORS[g.pending!]!;
  // 상대가 방금 낸 상자도 후보에 넣어야 하므로, 그 상자를 아직 안 낸 것으로 봅니다
  const candidates = COLORS.flatMap((c, i) => (c === color && (!g.used[opp][i] || i === g.pending) ? [i] : []));
  return candidates.reduce((a, i) => a + MEAN[i]!, 0) / candidates.length;
}

export function botMove(g: BoxesState, me: Seat, rand: () => number = Math.random): number {
  const mine = remaining(g, me)
    .map((i) => ({ i, n: g.arrangements[me][i]! }))
    .sort((a, b) => a.n - b.n);
  if (g.pending === null) {
    // 선일 때: 가운데쯤 숫자를 내되 조금 섞어서 읽히지 않게
    const k = Math.min(mine.length - 1, Math.max(0, Math.floor(mine.length / 2 + (rand() - 0.5) * mine.length)));
    return mine[k]!.i;
  }
  // 따라갈 때: 짐작한 숫자를 넘는 가장 작은 상자로 이기고, 못 넘으면 가장 작은 상자를 버립니다
  const guess = guessOpponent(g, me);
  const win = mine.find((m) => m.n > guess + 0.4);
  return (win ?? mine[0]!).i;
}
