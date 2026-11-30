import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import { drills, parts, tasks } from "../src/content";
import { specOf, starterOf } from "../src/content/types";

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

describe("내용", () => {
  test("id가 겹치지 않고 모양이 맞다", () => {
    const ids = [...parts.map((p) => `part:${p.id}`), ...drills.map((d) => d.id), ...tasks.map((t) => t.id)];
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of [...drills.map((d) => d.id), ...tasks.map((t) => t.id)]) expect(id).toMatch(ID);
  });

  test("문제마다 테스트가 2개 이상이고, 함수 문제는 시그니처가 있다", () => {
    for (const task of tasks) {
      expect(task.tests.length, task.id).toBeGreaterThanOrEqual(2);
      if (!task.io) expect(task.sig ?? "", task.id).toMatch(/^def solution\(.*\):$/);
    }
  });
});

function hasPython() {
  try {
    execFileSync("python3", ["--version"]);
    return true;
  } catch {
    return false;
  }
}

describe.skipIf(!hasPython())("채점기(python3)", () => {
  test("모범 답안은 통과하고, 시작 코드는 통과하지 못하고, 예시는 에러 없이 돈다", () => {
    const jobs = [
      ...tasks.map((task) => ({ id: task.id, code: task.answer, spec: specOf(task), expect: "pass" })),
      ...tasks.map((task) => ({ id: `${task.id} (시작 코드)`, code: starterOf(task), spec: specOf(task), expect: "fail" })),
      ...drills
        .filter((d) => d.example)
        .map((d) => ({ id: `${d.id} (예시)`, code: d.example, spec: { mode: "run", stdin: d.stdin ?? "" }, expect: "clean" })),
    ];
    const script = fileURLToPath(new URL("./check.py", import.meta.url));
    const out = execFileSync("python3", [script], { input: JSON.stringify(jobs), encoding: "utf8", timeout: 120_000 });
    expect(JSON.parse(out)).toEqual([]);
  });
});
