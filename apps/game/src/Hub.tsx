import type { Go } from "./App";

const GAMES = [
  {
    path: "/signal",
    title: "Signal",
    sub: "9칸 수식 추리",
    lead: "참인 수식을 숨기고, 신호등을 단서로 상대의 수식을 먼저 맞힙니다.",
    modes: "온라인 1:1 · 혼자 연습",
    art: (
      <span className="art">
        {["g", "y", "r", "g", "g"].map((s, i) => (
          <i key={i} className={`dot s-${s}`} />
        ))}
      </span>
    ),
  },
  {
    path: "/boxes",
    title: "상자 7개",
    sub: "숨긴 숫자 겨루기",
    lead: "숫자 큐브를 상자에 숨기고, 상대 상자의 색만 보고 하나씩 냅니다.",
    modes: "같은 기기 · 봇",
    art: (
      <span className="art">
        {["black", "silver", "gray", "white", "gray", "silver", "black"].map((c, i) => (
          <i key={i} className={`chip c-${c}`} />
        ))}
      </span>
    ),
  },
  {
    path: "/omok",
    title: "입찰 오목",
    sub: "점수를 걸어 두는 오목",
    lead: "고른 세 칸에 몰래 점수를 걸고, 이긴 칸에만 돌을 놓아 정확히 5목을 만듭니다.",
    modes: "같은 기기 · 봇",
    art: (
      <span className="art">
        {[0, 1, 0, 0, 1].map((s, i) => (
          <i key={i} className={`stone s${s}`} />
        ))}
      </span>
    ),
  },
];

/** 첫 화면: 세 게임 목록 */
export function Hub({ go }: { go: Go }) {
  return (
    <div className="hub">
      <h1 className="sr-only">mlnl 게임</h1>
      <ul className="games">
        {GAMES.map((g) => (
          <li key={g.path}>
            <a
              href={g.path}
              className="game"
              onClick={(e) => {
                e.preventDefault();
                go(g.path);
              }}
            >
              <span className="game-head">
                <b className={`game-title${g.path === "/signal" ? " mono" : ""}`}>{g.title}</b>
                <span className="muted">{g.sub}</span>
              </span>
              {g.art}
              <span className="game-lead">{g.lead}</span>
              <span className="muted small">{g.modes}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
