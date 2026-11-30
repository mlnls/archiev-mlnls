// 푼 문제와 쓰던 코드는 이 브라우저(localStorage)에만 둡니다.
import { useSyncExternalStore } from "react";

const KEY = "coding:v1";

type Store = { solved: Record<string, number>; code: Record<string, string> };

function load(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as Partial<Store>;
      return { solved: s.solved ?? {}, code: s.code ?? {} };
    }
  } catch {
    // 저장소를 못 쓰는 브라우저(사생활 보호 모드 등)에서도 화면은 그대로 동작합니다
  }
  return { solved: {}, code: {} };
}

let store = load();
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function write() {
  clearTimeout(timer);
  timer = undefined;
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    // 위와 같음
  }
}

/** 타자를 칠 때마다 쓰지 않도록 모았다가 씁니다. 그사이 탭을 닫거나 새로 고쳐도 남도록 떠날 때 마저 씁니다. */
function persist() {
  clearTimeout(timer);
  timer = setTimeout(write, 300);
}

addEventListener("pagehide", () => {
  if (timer) write();
});

export const progress = {
  get: () => store,
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  solve(id: string) {
    if (store.solved[id]) return;
    store = { ...store, solved: { ...store.solved, [id]: Date.now() } };
    write();
    for (const fn of listeners) fn();
  },
  /** 코드는 화면을 다시 그릴 필요가 없어서 알리지 않습니다 */
  saveCode(id: string, code: string) {
    store.code[id] = code;
    persist();
  },
  clearCode(id: string) {
    delete store.code[id];
    persist();
  },
};

export function useSolved() {
  return useSyncExternalStore(progress.subscribe, () => progress.get().solved);
}
