// 파이썬용으로 몇 가지만 거든 textarea: Tab 들여쓰기, Enter 때 들여쓰기 유지(콜론 뒤면 한 단계 더),
// 빈 들여쓰기에서 Backspace는 4칸씩, Cmd/Ctrl+Enter 실행, Esc로 빠져나가기(그다음 Tab은 포커스 이동).
import { useRef, type KeyboardEvent } from "react";

type Props = { value: string; onChange(v: string): void; onRun?(): void; label: string; minLines?: number };

export function Editor({ value, onChange, onRun, label, minLines = 3 }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const lines = value.split("\n").length;

  function replace(text: string, start: number, end: number) {
    const ta = ref.current!;
    ta.setSelectionRange(start, end);
    // execCommand를 쓰면 브라우저의 되돌리기(Cmd+Z)가 살아 있습니다
    if (!document.execCommand("insertText", false, text)) {
      ta.setRangeText(text, start, end, "end");
      onChange(ta.value);
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    const ta = e.currentTarget;
    const { selectionStart: s, selectionEnd: end, value: v } = ta;
    const lineStart = v.lastIndexOf("\n", s - 1) + 1;

    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      onRun?.();
    } else if (e.key === "Escape") {
      ta.blur();
    } else if (e.key === "Tab") {
      e.preventDefault();
      if (s === end && !e.shiftKey) {
        replace(" ".repeat(4 - ((s - lineStart) % 4)), s, s);
        return;
      }
      const last = end > s && v[end - 1] === "\n" ? end - 1 : end;
      const nl = v.indexOf("\n", last);
      const blockEnd = nl === -1 ? v.length : nl;
      const block = v
        .slice(lineStart, blockEnd)
        .split("\n")
        .map((l) => (e.shiftKey ? l.replace(/^ {1,4}/, "") : `    ${l}`))
        .join("\n");
      replace(block, lineStart, blockEnd);
      ta.setSelectionRange(lineStart, lineStart + block.length);
    } else if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const before = v.slice(lineStart, s);
      let indent = before.match(/^ */)![0];
      if (/:\s*(#.*)?$/.test(before)) indent += "    ";
      replace(`\n${indent}`, s, end);
    } else if (e.key === "Backspace" && s === end && s > lineStart) {
      const before = v.slice(lineStart, s);
      if (/^ +$/.test(before)) {
        e.preventDefault();
        replace("", s - (before.length % 4 || 4), s);
      }
    }
  }

  return (
    <div className="editor">
      <pre className="gutter" aria-hidden="true">
        {Array.from({ length: lines }, (_, i) => i + 1).join("\n")}
      </pre>
      <textarea
        ref={ref}
        value={value}
        rows={Math.max(minLines, lines)}
        wrap="off"
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        aria-label={label}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
      />
    </div>
  );
}
