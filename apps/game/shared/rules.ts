// 9칸 수식 추리 게임의 규칙. 서버(판정)와 화면(입력 검사, 표시)이 함께 씁니다.
// 내부에서는 ASCII(+ - * / ^ =)로 다루고, 화면에서만 × ÷ − 로 보여 줍니다.

export const LENGTH = 9;
export const DIGITS = "0123456789";
export const OPS = "+-*/^";
export const KEYS = [...DIGITS, ...OPS, "="] as const;
export type Signal = "g" | "y" | "r";

const SHOW: Record<string, string> = { "*": "×", "/": "÷", "-": "−" };
export const show = (ch: string) => SHOW[ch] ?? ch;

const isSymbol = (ch: string) => OPS.includes(ch) || ch === "=";

/** 키보드 입력을 게임 문자로. 쓸 수 없는 키는 null */
export function keyToChar(key: string): string | null {
  const k = key === "x" || key === "X" || key === "×" ? "*" : key === "÷" ? "/" : key === "−" ? "-" : key;
  return k.length === 1 && (DIGITS.includes(k) || OPS.includes(k) || k === "=") ? k : null;
}

/** 추측은 참일 필요가 없고, 9칸이 모두 쓸 수 있는 문자이기만 하면 됩니다 */
export function isGuess(s: unknown): s is string {
  return typeof s === "string" && s.length === LENGTH && [...s].every((ch) => DIGITS.includes(ch) || isSymbol(ch));
}

// ---------- 정확한 계산: 분수(BigInt)로 계산해 1÷3×3=1 같은 식도 오차 없이 판정합니다 ----------

type Q = { n: bigint; d: bigint };
const gcd = (a: bigint, b: bigint): bigint => {
  a = a < 0n ? -a : a;
  while (b) [a, b] = [b, a % b];
  return a;
};
const q = (n: bigint, d = 1n): Q => {
  if (d < 0n) [n, d] = [-n, -d];
  const g = gcd(n, d) || 1n;
  return { n: n / g, d: d / g };
};
const MAX_BITS = 512n;

class Invalid extends Error {}

function apply(a: Q, op: string, b: Q): Q {
  switch (op) {
    case "+": return q(a.n * b.d + b.n * a.d, a.d * b.d);
    case "-": return q(a.n * b.d - b.n * a.d, a.d * b.d);
    case "*": return q(a.n * b.n, a.d * b.d);
    case "/":
      if (b.n === 0n) throw new Invalid("0으로 나눌 수 없습니다");
      return q(a.n * b.d, a.d * b.n);
    case "^": {
      // 지수는 항상 0 이상의 정수입니다(음수 부호와 괄호가 없으므로)
      if (b.d !== 1n) throw new Invalid("지수가 정수가 아닙니다");
      if (a.n === 0n && b.n === 0n) throw new Invalid("0^0은 정해지지 않았습니다");
      const absN = a.n < 0n ? -a.n : a.n;
      const bits = BigInt((absN > a.d ? absN : a.d).toString(2).length);
      if (b.n * bits > MAX_BITS) throw new Invalid("수가 너무 큽니다");
      return q(a.n ** b.n, a.d ** b.n);
    }
  }
  throw new Invalid("알 수 없는 기호");
}

/** 숫자와 연산자가 번갈아 오는 한 변을 계산합니다. ^ > × ÷ > + − 순서, ^는 오른쪽부터 */
function evaluateSide(side: string): Q {
  const nums: Q[] = [];
  const ops: string[] = [];
  for (const m of side.matchAll(/(\d+)|([+\-*/^])/g)) {
    if (m[1] !== undefined) nums.push(q(BigInt(m[1])));
    else ops.push(m[2]!);
  }
  if (nums.length !== ops.length + 1) throw new Invalid("식이 완성되지 않았습니다");
  const prec = (op: string) => (op === "^" ? 3 : op === "*" || op === "/" ? 2 : 1);
  // 셔팅야드: 우선순위가 높은 것부터 줄여 갑니다
  const outN: Q[] = [nums[0]!];
  const outO: string[] = [];
  const reduce = () => {
    const b = outN.pop()!;
    const a = outN.pop()!;
    outN.push(apply(a, outO.pop()!, b));
  };
  ops.forEach((op, i) => {
    while (outO.length) {
      const top = outO[outO.length - 1]!;
      if (prec(top) > prec(op) || (prec(top) === prec(op) && op !== "^")) reduce();
      else break;
    }
    outO.push(op);
    outN.push(nums[i + 1]!);
  });
  while (outO.length) reduce();
  return outN[0]!;
}

export type Check = { ok: true } | { ok: false; reason: string };

/** 비밀 수식 규칙: 9칸, 등호 1개 이상, 기호 연속 금지, 0으로 시작하는 여러 자리 수 금지, 모든 변이 같은 값 */
export function checkEquation(s: string): Check {
  if (typeof s !== "string" || s.length !== LENGTH) return { ok: false, reason: `${LENGTH}칸을 모두 채워 주세요` };
  if (!isGuess(s)) return { ok: false, reason: "쓸 수 없는 문자가 있습니다" };
  if (!s.includes("=")) return { ok: false, reason: "등호(=)가 하나 이상 있어야 합니다" };
  if (isSymbol(s[0]!) || isSymbol(s[LENGTH - 1]!)) return { ok: false, reason: "기호로 시작하거나 끝날 수 없습니다" };
  for (let i = 1; i < LENGTH; i++) if (isSymbol(s[i]!) && isSymbol(s[i - 1]!)) return { ok: false, reason: "기호를 연속으로 쓸 수 없습니다" };
  if (/(^|[^\d])0\d/.test(s)) return { ok: false, reason: "0으로 시작하는 여러 자리 수는 쓸 수 없습니다" };
  try {
    const sides = s.split("=").map(evaluateSide);
    const first = sides[0]!;
    if (!sides.every((v) => v.n === first.n && v.d === first.d)) return { ok: false, reason: "수식이 참이 아닙니다" };
  } catch (e) {
    if (e instanceof Invalid) return { ok: false, reason: e.message };
    throw e;
  }
  return { ok: true };
}

/** 워들 방식: 초록을 먼저 칠하고, 남은 개수만큼 앞에서부터 노랑, 나머지는 빨강 */
export function signals(guess: string, answer: string): Signal[] {
  const out: Signal[] = Array(LENGTH).fill("r");
  const left = new Map<string, number>();
  for (let i = 0; i < LENGTH; i++) {
    if (guess[i] === answer[i]) out[i] = "g";
    else left.set(answer[i]!, (left.get(answer[i]!) ?? 0) + 1);
  }
  for (let i = 0; i < LENGTH; i++) {
    if (out[i] === "g") continue;
    const n = left.get(guess[i]!) ?? 0;
    if (n > 0) {
      out[i] = "y";
      left.set(guess[i]!, n - 1);
    }
  }
  return out;
}

export const solved = (s: Signal[]) => s.every((x) => x === "g");

/** 컴퓨터 상대가 쓸 참인 수식. 왼쪽에 식을 만들고 값이 남은 칸 수와 맞으면 씁니다 */
export function randomEquation(rand: () => number = Math.random): string {
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)]!;
  const num = (len: number) => {
    let s = String(1 + Math.floor(rand() * 9));
    while (s.length < len) s += String(Math.floor(rand() * 10));
    return s;
  };
  for (let tries = 0; tries < 100_000; tries++) {
    const leftLen = pick([3, 4, 5, 5, 6, 6, 7]);
    // 왼쪽을 숫자 덩어리 길이로 나눕니다. 덩어리 사이마다 연산자 한 칸
    const parts: number[] = [];
    let room = leftLen;
    while (room > 0) {
      const len = Math.min(room, pick([1, 1, 1, 2, 2]));
      parts.push(len);
      room -= len + 1;
    }
    if (room !== -1 || parts.length < 2) continue;
    const left = parts.map(num).reduce((acc, n) => `${acc}${pick(["+", "-", "*", "*", "/", "^"])}${n}`);
    const eq = `${left}=`;
    try {
      const v = evaluateSide(left);
      if (v.d !== 1n || v.n < 0n) continue;
      const s = `${eq}${v.n}`;
      if (s.length === LENGTH && checkEquation(s).ok) return s;
    } catch (e) {
      if (!(e instanceof Invalid)) throw e;
    }
  }
  return "120+3=123"; // 거의 닿지 않는 자리
}
