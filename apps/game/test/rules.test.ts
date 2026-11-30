import { describe, expect, it } from "vitest";
import { checkEquation, isGuess, randomEquation, signals } from "../shared/rules";

describe("checkEquation", () => {
  it.each(["123+4=127", "2^3^2=512", "9^0+8*1=9", "1/3*3=1+0", "12=3*4=12", "8/4=2=4/2"])("accepts %s", (s) => {
    expect(checkEquation(s)).toEqual({ ok: true });
  });

  it.each([
    ["12+34=46", "9칸"],
    ["123+4=128", "참이 아닙니다"],
    ["123+45678", "등호"],
    ["12+-3=9+0", "연속"],
    ["+12+3=150", "시작하거나"],
    ["07+5=12+0", "0으로 시작"],
    ["1/0=1/0+0", "0으로 나눌"],
    ["0^0=1+0+0", "0^0"],
    ["9^9^9=999", "너무 큽니다"],
    ["12a+3=150", "쓸 수 없는"],
  ])("rejects %s", (s, why) => {
    const r = checkEquation(s);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toContain(why);
  });
});

describe("signals", () => {
  it("colours exact, misplaced and missing characters", () => {
    expect(signals("123+4=127", "123+4=127").join("")).toBe("ggggggggg");
    expect(signals("321+4=127", "123+4=127").join("")).toBe("ygygggggg");
  });

  it("counts duplicates like Wordle: greens first, then yellows from the left, extras red", () => {
    // 정답에 1이 두 개(0번, 6번). 6번 자리는 초록, 남은 1 하나는 앞에서부터 노랑, 나머지 1은 빨강
    expect(signals("211111111", "123+4=127").join("")).toBe("yyrrrrgrr");
    expect(signals("111111111", "123+4=127").join("")).toBe("grrrrrgrr");
  });
});

describe("randomEquation", () => {
  it("always makes a valid 9-character equation", () => {
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < 300; i++) expect(checkEquation(randomEquation(rand))).toEqual({ ok: true });
  });
});

it("guesses need not be true, only nine allowed characters", () => {
  expect(isGuess("999999999")).toBe(true);
  expect(isGuess("99999999")).toBe(false);
  expect(isGuess("9999x9999")).toBe(false);
});
