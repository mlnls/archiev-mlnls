/** 한 문제. tests의 각 줄은 [인자 식, 기대값 식](io 문제는 [표준 입력, 기대 출력])입니다. */
export type Task = {
  id: string;
  q: string;
  /** 함수 첫 줄. 예: "def solution(n, m):" */
  sig?: string;
  /** 표준 입력을 읽고 print로 답하는 문제(백준식) */
  io?: boolean;
  starter?: string;
  tests: [string, string][];
  /** 리스트 순서는 상관없이 비교 */
  cmp?: "unordered";
  hint?: string;
  answer: string;
};

export type Drill = {
  id: string;
  title: string;
  body: string;
  /** 고쳐 가며 실행해 보는 예시. 외울 코드 모음에도 실립니다. */
  example?: string;
  /** 예시를 실행할 때 넣을 표준 입력 */
  stdin?: string;
  tasks: Task[];
};

export type Part = { id: string; title: string; week?: number; intro: string; drills: Drill[] };

export type Spec =
  | { mode: "func"; tests: [string, string][]; cmp?: "unordered" }
  | { mode: "io"; tests: [string, string][] }
  | { mode: "run"; stdin?: string };

export function specOf(task: Task): Spec {
  return task.io ? { mode: "io", tests: task.tests } : { mode: "func", tests: task.tests, cmp: task.cmp };
}

export function starterOf(task: Task): string {
  if (task.starter !== undefined) return task.starter;
  if (task.io) return "import sys\ninput = sys.stdin.readline\n\n";
  return `${task.sig ?? "def solution():"}\n    answer = None\n    return answer\n`;
}

/**
 * 템플릿 문자열의 공통 들여쓰기를 걷어 냅니다. 역슬래시는 그대로 두고(String.raw, 파이썬의 "\n"이 살아 있도록),
 * 본문의 인라인 코드 표시인 \` 만 ` 로 되돌립니다.
 */
export function t(strings: TemplateStringsArray, ...values: unknown[]): string {
  const raw = String.raw({ raw: strings.raw }, ...values).replace(/\\`/g, "`");
  const lines = raw.replace(/^\n/, "").replace(/\s+$/, "").split("\n");
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)![0].length));
  return lines.map((l) => l.slice(indent)).join("\n");
}
