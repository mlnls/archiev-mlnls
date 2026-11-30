import { useState, useSyncExternalStore } from "react";
import { starterOf, specOf, type Task } from "./content/types";
import { Editor } from "./Editor";
import { inline } from "./md";
import { progress, useSolved } from "./progress";
import { pyStatus, run, type CaseResult, type RunResult } from "./runner";

function RunButton({ busy, onClick, label }: { busy: boolean; onClick(): void; label: string }) {
  const status = useSyncExternalStore(pyStatus.subscribe, pyStatus.get);
  const text = busy ? (status === "ready" ? "실행 중…" : "파이썬 불러오는 중…") : label;
  return (
    <button type="button" className="btn primary" onClick={onClick} disabled={busy}>
      {text}
    </button>
  );
}

/** 예시 코드: 고쳐 가며 실행해 보는 칸 */
export function Playground({ code: original, stdin }: { code: string; stdin?: string }) {
  const [code, setCode] = useState(original);
  const [res, setRes] = useState<RunResult | null>(null);
  const [busy, setBusy] = useState(false);

  async function go() {
    if (busy) return;
    setBusy(true);
    setRes(await run(code, { mode: "run", stdin: stdin ?? "" }));
    setBusy(false);
  }

  return (
    <section className="play">
      <div className="play-head">
        <h2 className="label">예시: 고쳐서 실행해 보세요</h2>
        {stdin ? <span className="muted small">표준 입력이 들어간 채로 실행됩니다</span> : null}
      </div>
      <Editor value={code} onChange={setCode} onRun={go} label="예시 코드" />
      <div className="actions">
        <RunButton busy={busy} onClick={go} label="실행" />
        {code !== original ? (
          <button type="button" className="btn" onClick={() => setCode(original)}>
            처음 코드로
          </button>
        ) : null}
        <span className="muted small keys">⌘/Ctrl + Enter</span>
      </div>
      {res ? (
        <div className="result" aria-live="polite">
          {res.timeout ? <p className="bad">6초 안에 끝나지 않아 멈췄습니다. 무한 루프가 없는지 보세요.</p> : null}
          {res.out ? <pre className="out">{res.out}</pre> : null}
          {res.err ? <pre className="err">{res.err}</pre> : null}
          {!res.timeout && !res.out && !res.err ? <p className="muted small">출력이 없습니다. print로 찍어 보세요.</p> : null}
        </div>
      ) : null}
    </section>
  );
}

function Case({ c, io }: { c: CaseResult; io: boolean }) {
  return (
    <li className={c.ok ? "case ok" : "case no"}>
      <span className="mark" aria-label={c.ok ? "통과" : "실패"}>
        {c.ok ? "✓" : "✗"}
      </span>
      <div className="case-body">
        {io ? (
          <>
            <div className="kv">
              <span>입력</span>
              <pre>{c.input}</pre>
            </div>
            <div className="kv">
              <span>기대 출력</span>
              <pre>{c.want}</pre>
            </div>
            <div className="kv">
              <span>내 출력</span>
              <pre>{c.got || "(없음)"}</pre>
            </div>
          </>
        ) : (
          <>
            <code className="call">solution({c.input})</code>
            <div className="kv">
              <span>기대</span>
              <code>{c.want}</code>
            </div>
            {!c.err ? (
              <div className="kv">
                <span>결과</span>
                <code>{c.got}</code>
              </div>
            ) : null}
            {c.out ? (
              <div className="kv">
                <span>print</span>
                <pre>{c.out}</pre>
              </div>
            ) : null}
          </>
        )}
        {c.err ? <pre className="err">{c.err}</pre> : null}
      </div>
    </li>
  );
}

export function TaskView({ task, n }: { task: Task; n: number }) {
  const solved = useSolved();
  const starter = starterOf(task);
  const [code, setCode] = useState(() => progress.get().code[task.id] ?? starter);
  const [res, setRes] = useState<RunResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<"" | "hint" | "answer">("");

  function change(v: string) {
    setCode(v);
    progress.saveCode(task.id, v);
  }

  async function go() {
    if (busy) return;
    setBusy(true);
    const r = await run(code, specOf(task));
    setRes(r);
    setBusy(false);
    if (r.cases?.length && r.cases.every((c) => c.ok)) progress.solve(task.id);
  }

  function reset() {
    if (code !== starter && !confirm("쓴 코드를 지우고 처음 코드로 되돌릴까요?")) return;
    setCode(starter);
    progress.clearCode(task.id);
    setRes(null);
  }

  const passed = res?.cases?.filter((c) => c.ok).length ?? 0;
  const total = res?.cases?.length ?? 0;
  const done = Boolean(solved[task.id]);

  return (
    <section className="task" id={task.id}>
      <h2 className="task-title">
        <span className={done ? "check on" : "check"} aria-label={done ? "푼 문제" : "안 푼 문제"} />
        문제 {n}
      </h2>
      <p className="q" dangerouslySetInnerHTML={{ __html: inline(task.q) }} />
      {!task.io ? (
        <p className="examples muted small">
          예: <code>solution({task.tests[0]![0]})</code> → <code>{task.tests[0]![1]}</code>
        </p>
      ) : null}
      <Editor value={code} onChange={change} onRun={go} label={`문제 ${n} 코드`} minLines={5} />
      <div className="actions">
        <RunButton busy={busy} onClick={go} label="채점" />
        {task.hint ? (
          <button type="button" className="btn" aria-expanded={open === "hint"} onClick={() => setOpen(open === "hint" ? "" : "hint")}>
            힌트
          </button>
        ) : null}
        <button type="button" className="btn" aria-expanded={open === "answer"} onClick={() => setOpen(open === "answer" ? "" : "answer")}>
          답 보기
        </button>
        <button type="button" className="btn ghost" onClick={reset}>
          처음 코드로
        </button>
      </div>
      {open === "hint" ? <p className="hint" dangerouslySetInnerHTML={{ __html: inline(task.hint ?? "") }} /> : null}
      {open === "answer" ? (
        <div className="answer">
          <pre>{task.answer}</pre>
          <p className="muted small">읽고 이해했으면 이 칸을 닫고, 내 코드를 지운 다음 안 보고 다시 쳐 보세요. 손이 기억하는 건 그때입니다.</p>
        </div>
      ) : null}
      {res ? (
        <div className="result" aria-live="polite">
          {res.timeout ? <p className="bad">6초 안에 끝나지 않아 멈췄습니다. 무한 루프(while 조건, 증가를 빠뜨림)를 확인하세요.</p> : null}
          {res.err ? <pre className="err">{res.err}</pre> : null}
          {total ? (
            <>
              <p className={passed === total ? "good" : "bad"}>
                {passed === total ? `모두 통과했습니다 (${total}/${total})` : `${total}개 중 ${passed}개 통과`}
              </p>
              <ul className="cases">
                {res.cases!.map((c, i) => (
                  <Case key={i} c={c} io={Boolean(task.io)} />
                ))}
              </ul>
            </>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
