// 파이썬 실행기. Pyodide는 워커(public/py-worker.js)에서 돌고,
// 정해진 시간 안에 답이 없으면(무한 루프) 워커를 끊고 다음 실행 때 새로 띄웁니다.
import harness from "./harness.py?raw";
import type { Spec } from "./content/types";

export type CaseResult = { ok: boolean; input: string; want: string; got: string; out: string; err: string };
export type RunResult = { cases?: CaseResult[]; out?: string; err?: string; timeout?: boolean };
export type PyStatus = "idle" | "loading" | "ready" | "failed";

const TIMEOUT_MS = 6000;

let worker: Worker | null = null;
let booting: Promise<Worker> | null = null;
let status: PyStatus = "idle";
let seq = 0;
let queue: Promise<unknown> = Promise.resolve();
const listeners = new Set<() => void>();

function setStatus(next: PyStatus) {
  status = next;
  for (const fn of listeners) fn();
}

export const pyStatus = {
  get: () => status,
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};

function kill() {
  worker?.terminate();
  worker = null;
  booting = null;
}

export function boot(): Promise<Worker> {
  if (booting) return booting;
  setStatus("loading");
  const w = new Worker("/py-worker.js");
  worker = w;
  booting = new Promise<Worker>((resolve, reject) => {
    w.onmessage = (e: MessageEvent) => {
      if (e.data.type === "ready") {
        setStatus("ready");
        resolve(w);
      } else if (e.data.type === "fatal") {
        reject(new Error(e.data.error));
      }
    };
    w.onerror = () => reject(new Error("파이썬을 불러오지 못했습니다"));
  }).catch((err: unknown) => {
    kill();
    setStatus("failed");
    throw err;
  });
  w.postMessage({ type: "init", harness });
  return booting;
}

function runOnce(code: string, spec: Spec): Promise<RunResult> {
  return boot().then(
    (w) =>
      new Promise<RunResult>((resolve) => {
        const id = ++seq;
        const timer = setTimeout(() => {
          kill();
          setStatus("idle");
          resolve({ timeout: true });
        }, TIMEOUT_MS);
        w.onmessage = (e: MessageEvent) => {
          if (e.data.type !== "result" || e.data.id !== id) return;
          clearTimeout(timer);
          if (e.data.error) {
            // 파이썬 인터프리터 자체가 망가졌을 수 있으니 새로 띄웁니다
            kill();
            setStatus("idle");
            resolve({ err: `실행기가 멈췄습니다. 다시 실행해 보세요.\n${e.data.error}` });
          } else {
            resolve(JSON.parse(e.data.result) as RunResult);
          }
        };
        w.postMessage({ type: "run", id, code, spec: JSON.stringify(spec) });
      }),
    (err: unknown) => ({ err: err instanceof Error ? err.message : String(err) }),
  );
}

/** 한 번에 하나씩 실행합니다. 시간 제한이 앞 실행에 영향을 받지 않도록 줄을 세웁니다. */
export function run(code: string, spec: Spec): Promise<RunResult> {
  const next = queue.then(() => runOnce(code, spec));
  queue = next.catch(() => undefined);
  return next;
}
