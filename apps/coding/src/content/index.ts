import { list, string } from "./basics";
import { grid, sim } from "./grid";
import { count, dict, sorting } from "./hash";
import { io, dp, math, range } from "./more";
import { brute, ds, graph } from "./search";
import type { Drill, Part, Task } from "./types";

/** 스터디 주차 순서(1주 문법·문자열·2차원 → 2주 해시·정렬·완전탐색 → 3주 DFS/BFS → 4주 시뮬레이션) 뒤에 나머지 */
export const parts: Part[] = [list, string, grid, dict, count, sorting, ds, brute, graph, sim, range, dp, math, io];

export const drills: (Drill & { part: Part })[] = parts.flatMap((part) => part.drills.map((d) => ({ ...d, part })));

export const tasks: (Task & { drill: Drill })[] = drills.flatMap((d) => d.tasks.map((task) => ({ ...task, drill: d })));

export function findDrill(id: string) {
  return drills.find((d) => d.id === id);
}
