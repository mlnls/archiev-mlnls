import { describe, expect, it } from "vitest";
import * as B from "../shared/boxes";
import * as O from "../shared/omok";

const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

describe("boxes", () => {
  const rules = { allowEqual: true };

  it("checks the arrangement rules", () => {
    expect(B.checkArrangement([0, 1, 2, 3, 4, 5, 6], rules).ok).toBe(true);
    expect(B.checkArrangement([0, 0, 1, 1, 2, 2, 9], rules).ok).toBe(true);
    expect(B.checkArrangement([0, 0, 1, 1, 2, 2, 9], { allowEqual: false })).toMatchObject({ ok: false, reason: expect.stringContaining("연달아") });
    expect(B.checkArrangement([1, 1, 1, 2, 3, 4, 5], rules)).toMatchObject({ ok: false, reason: expect.stringContaining("2개뿐") });
    expect(B.checkArrangement([2, 3, 4, 5, 6, 7, 8], rules)).toMatchObject({ ok: false, reason: expect.stringContaining("30 이하") });
    expect(B.checkArrangement([1, 0, 2, 3, 4, 5, 6], rules)).toMatchObject({ ok: false, reason: expect.stringContaining("오름차순") });
    expect(B.checkArrangement([0, 1, 2, null, 4, 5, 6], rules).ok).toBe(false);
  });

  it("makes valid random arrangements", () => {
    const rand = seeded(3);
    for (let i = 0; i < 200; i++) {
      expect(B.checkArrangement(B.randomArrangement(rules, rand), rules).ok).toBe(true);
      expect(B.checkArrangement(B.randomArrangement({ allowEqual: false }, rand), { allowEqual: false }).ok).toBe(true);
    }
  });

  it("scores rounds: bigger wins and leads, ties keep the leader", () => {
    let g = B.start(rules, [[0, 1, 2, 3, 4, 5, 6], [0, 1, 2, 3, 4, 5, 9]], 0);
    expect(() => B.play(g, 1, 0)).toThrow("차례");
    g = B.play(g, 0, 3); // 선이 3번 상자(흰색, 3)
    expect(B.toMove(g)).toBe(1);
    g = B.play(g, 1, 3); // 3 대 3: 비김, 선 유지
    expect(g.scores).toEqual([0, 0]);
    expect(g.leader).toBe(0);
    g = B.play(B.play(g, 0, 0), 1, 6); // 0 대 9: 1번 자리가 이기고 선
    expect(g.scores).toEqual([0, 1]);
    expect(g.leader).toBe(1);
    expect(() => B.play(B.play(g, 1, 5), 0, 3)).toThrow("이미 낸");
  });

  it("ends after seven rounds, and a tie means a rematch", () => {
    let g = B.start(rules, [[0, 1, 2, 3, 4, 5, 6], [0, 1, 2, 3, 4, 5, 6]], 0);
    for (let i = 0; i < 7; i++) g = B.play(B.play(g, 0, i), 1, i);
    expect(B.result(g)).toBe("tie");
  });

  it("lets the bot finish whole games without illegal moves", () => {
    const rand = seeded(9);
    for (let n = 0; n < 50; n++) {
      let g = B.start(rules, [B.randomArrangement(rules, rand), B.randomArrangement(rules, rand)], 0);
      while (!B.isOver(g)) {
        const s = B.toMove(g);
        g = B.play(g, s, B.botMove(g, s, rand));
      }
      expect(B.result(g)).not.toBeNull();
    }
  });
});

describe("bidding omok", () => {
  const idx = (r: number, c: number) => r * O.N + c;

  it("accepts only three empty cells in a straight line", () => {
    const g = O.start(0);
    expect(O.isLine(g.board, [idx(0, 0), idx(0, 1), idx(0, 2)])).toBe(true);
    expect(O.isLine(g.board, [idx(2, 2), idx(0, 0), idx(1, 1)])).toBe(true);
    expect(O.isLine(g.board, [idx(0, 4), idx(1, 3), idx(2, 2)])).toBe(true);
    expect(O.isLine(g.board, [idx(0, 0), idx(0, 1), idx(0, 3)])).toBe(false);
    expect(O.isLine(g.board, [idx(0, 11), idx(0, 12), idx(1, 0)])).toBe(false);
  });

  it("gives each cell to the higher bid, ties to the non-chooser, and carries half of the unspent points", () => {
    let g = O.choose(O.start(0), [idx(6, 4), idx(6, 5), idx(6, 6)]);
    expect(O.checkBets([0, 5, 5], 10).ok).toBe(false);
    expect(O.checkBets([4, 4, 4], 10).ok).toBe(false);
    g = O.bet(g, 0, [5, 1, 1]); // 3점 남김 → 1점 이월
    g = O.bet(g, 1, [1, 1, 2]); // 6점 남김 → 3점 이월
    expect(g.rounds[0]!.winners).toEqual([0, 1, 1]); // 가운데는 동점 → 고르지 않은 1번
    expect(g.budgets).toEqual([11, 13]);
    expect(g.chooser).toBe(1);
  });

  it("counts exactly five, not six or more", () => {
    const board = Array(O.N * O.N).fill(O.EMPTY);
    for (let c = 0; c < 5; c++) board[idx(0, c)] = 0;
    expect(O.fives(board, 0)).toHaveLength(1);
    board[idx(0, 5)] = 0;
    expect(O.fives(board, 0)).toHaveLength(0);
  });

  it("decides a same-round double five by count, then for the non-chooser", () => {
    let g = O.start(0);
    // 0번은 (0,0)~(0,3), 1번은 (2,0)~(2,3)까지 깔아 둡니다
    for (let c = 0; c < 4; c++) {
      g.board[idx(0, c)] = 0;
      g.board[idx(2, c)] = 1;
    }
    g = O.choose(g, [idx(0, 4), idx(1, 4), idx(2, 4)]);
    g = O.bet(g, 0, [5, 1, 1]);
    g = O.bet(g, 1, [1, 1, 5]); // 둘 다 5목 하나씩 → 고르지 않은 1번 승
    expect(g.winner).toBe(1);
    expect(g.fives).toHaveLength(5);
  });

  it("lets two bots finish games", () => {
    const rand = seeded(5);
    for (let n = 0; n < 10; n++) {
      let g = O.start(0);
      while (g.winner === null) {
        g = O.choose(g, O.botChoose(g, g.chooser, rand));
        g = O.bet(O.bet(g, 0, O.botBet(g, 0, rand)), 1, O.botBet(g, 1, rand));
      }
      expect(g.winner).not.toBeNull();
    }
  });
});
