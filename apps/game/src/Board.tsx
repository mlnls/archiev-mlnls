import { useCallback, useEffect, useRef, useState } from "react";
import { keyToChar, LENGTH, show, type Signal } from "../shared/rules";
import type { Guess } from "./api";

const LABEL: Record<Signal, string> = { g: "맞는 자리", y: "다른 자리", r: "없음" };

/** 9칸 한 줄. signals가 있으면 신호등 색을 칠합니다 */
export function Row({ chars = "", signals, active, small }: { chars?: string; signals?: Signal[]; active?: boolean; small?: boolean }) {
  return (
    <div className={`row${active ? " active" : ""}${small ? " small" : ""}`} role="group">
      {Array.from({ length: LENGTH }, (_, i) => {
        const ch = chars[i];
        const sig = signals?.[i];
        return (
          <span
            key={i}
            className={`tile${sig ? ` s-${sig}` : ""}${ch ? " filled" : ""}${active && i === chars.length ? " cursor" : ""}`}
            aria-label={ch ? `${show(ch)}${sig ? `, ${LABEL[sig]}` : ""}` : sig ? LABEL[sig] : "빈 칸"}
          >
            {ch ? show(ch) : ""}
          </span>
        );
      })}
    </div>
  );
}

/** 지금까지 받은 신호로 키 색을 정합니다(초록 > 노랑 > 빨강) */
export function knownKeys(guesses: Guess[]) {
  const rank = { g: 3, y: 2, r: 1 } as const;
  const out = new Map<string, Signal>();
  for (const { guess, signals } of guesses)
    [...guess].forEach((ch, i) => {
      const s = signals[i]!;
      const cur = out.get(ch);
      if (!cur || rank[s] > rank[cur]) out.set(ch, s);
    });
  return out;
}

const ROWS = [
  ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
  ["+", "-", "*", "/", "^", "=", "Backspace", "Enter"],
];

export function Keypad({ known, onKey, disabled }: { known?: Map<string, Signal>; onKey: (key: string) => void; disabled?: boolean }) {
  return (
    <div className="keypad" aria-label="입력 키">
      {ROWS.map((row, r) => (
        <div key={r} className="keys">
          {row.map((k) => {
            const wide = k === "Backspace" || k === "Enter";
            const sig = known?.get(k);
            return (
              <button
                key={k}
                type="button"
                className={`key${wide ? " wide" : ""}${k === "Enter" ? " enter" : ""}${sig ? ` s-${sig}` : ""}`}
                disabled={disabled}
                onClick={() => onKey(k)}
                aria-label={k === "Backspace" ? "지우기" : k === "Enter" ? "내기" : show(k)}
              >
                {k === "Backspace" ? "⌫" : k === "Enter" ? "내기" : show(k)}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** 화면 키패드와 실제 키보드를 같은 입력으로 받습니다. x는 ×, /는 ÷ */
export function useEntry(onSubmit: (value: string) => void | Promise<void>, enabled: boolean) {
  const [value, setValueState] = useState("");
  // 엔터 처리에서 최신 값을 읽으려고 ref에도 둡니다(상태 갱신 함수 안에서 부수 효과를 내지 않기 위해)
  const ref = useRef("");
  const setValue = useCallback((v: string) => {
    ref.current = v;
    setValueState(v);
  }, []);
  const press = useCallback(
    (key: string) => {
      if (!enabled) return;
      const v = ref.current;
      if (key === "Backspace") setValue(v.slice(0, -1));
      else if (key === "Enter") {
        if (v.length === LENGTH) void Promise.resolve(onSubmit(v));
      } else {
        const ch = keyToChar(key);
        if (ch && v.length < LENGTH) setValue(v + ch);
      }
    },
    [enabled, onSubmit, setValue],
  );
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      if (e.key === "Enter" || e.key === "Backspace" || keyToChar(e.key)) {
        e.preventDefault();
        press(e.key);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [press]);
  return { value, setValue, press };
}
