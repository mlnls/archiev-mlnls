import type { ReactNode } from "react";

export type Mode = "hot" | "bot";
export const seatNames = (mode: Mode) => (mode === "bot" ? (["나", "봇"] as const) : (["플레이어 1", "플레이어 2"] as const));
export const coin = () => (Math.random() < 0.5 ? 0 : 1) as 0 | 1;

/** 같은 기기 모드에서 비밀 정보를 보기 전에 화면 전체를 가립니다 */
export function PassScreen({ name, note, onReady }: { name: string; note?: string; onReady: () => void }) {
  return (
    <div className="pass" role="dialog" aria-modal="true" aria-label={`${name} 차례`}>
      <p className="pass-name">{name} 차례</p>
      <p className="muted">{note ?? "상대가 보지 않도록 기기를 넘겨 주세요."}</p>
      <button className="btn primary" autoFocus onClick={onReady}>
        준비됐어요
      </button>
    </div>
  );
}

/** 게임 시작 전: 같은 기기에서 둘이 / 봇과 대결 */
export function ModeMenu({ title, lead, rules, children, onStart }: { title: string; lead: string; rules: ReactNode; children?: ReactNode; onStart: (mode: Mode) => void }) {
  return (
    <div className="lobby">
      <section className="hero">
        <h1 className="title">{title}</h1>
        <p className="lead">{lead}</p>
      </section>
      {children}
      <section className="actions">
        <button className="btn primary" onClick={() => onStart("hot")}>
          같은 기기에서 둘이
        </button>
        <button className="btn" onClick={() => onStart("bot")}>
          봇과 대결
        </button>
      </section>
      <details className="rules" open>
        <summary>규칙</summary>
        {rules}
      </details>
    </div>
  );
}
