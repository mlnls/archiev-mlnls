import { useEffect, useState, type FormEvent } from "react";
import { api, errorText, type RoomView, type Stats } from "./api";
import type { Go } from "./App";
import { Row } from "./Board";

export function Lobby({ me, go }: { me: { username: string }; go: Go }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Stats>("/stats").then(setStats, () => {});
  }, []);

  async function create() {
    setError(null);
    try {
      go(`/r/${(await api<RoomView>("/rooms", { json: {} })).code}`);
    } catch (e) {
      setError(errorText(e));
    }
  }

  function join(e: FormEvent) {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (/^[A-Z0-9]{5}$/.test(c)) go(`/r/${c}`);
    else setError("방 코드는 다섯 자리입니다");
  }

  return (
    <div className="lobby">
      <section className="hero">
        <h1 className="title mono">Signal</h1>
        <p className="lead">
          {me.username}님, 9칸짜리 참인 수식을 숨기고 신호등을 단서로 상대의 수식을 먼저 맞혀 보세요.
        </p>
        <Row chars="123+4=127" signals={["g", "y", "r", "g", "g", "y", "g", "r", "r"]} small />
      </section>

      <section className="actions">
        <button className="btn primary" onClick={() => void create()}>
          방 만들기
        </button>
        <form className="join" onSubmit={join}>
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="방 코드" maxLength={5} aria-label="방 코드" autoCapitalize="characters" />
          <button className="btn">들어가기</button>
        </form>
        <button className="btn ghost" onClick={() => go("/solo")}>
          혼자 연습
        </button>
        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}
      </section>

      {stats ? (
        <section className="stats" aria-label="내 전적">
          <div>
            <span className="label">대전</span>
            <b>{stats.duel.win}승</b> {stats.duel.lose}패 {stats.duel.draw}무
          </div>
          <div>
            <span className="label">연습</span>
            <b>{stats.solo.solved}판</b> 맞힘{stats.solo.best ? ` · 최고 ${stats.solo.best}번 · 평균 ${stats.solo.avg}번` : ""}
          </div>
        </section>
      ) : null}

      <details className="rules">
        <summary>규칙</summary>
        <ul>
          <li>
            두 사람이 각자 <b>9칸짜리 참인 수식</b>을 몰래 정합니다. 쓸 수 있는 문자는 0~9와 + − × ÷ ^ = 입니다.
          </li>
          <li>등호가 하나 이상 있어야 하고, 기호를 연달아 쓰거나 07처럼 0으로 시작하는 수를 쓸 수 없습니다. 괄호와 음수 부호는 없습니다.</li>
          <li>계산 순서는 ^(오른쪽부터) → × ÷ → + − 입니다. 예: 2^3^2 = 2^9.</li>
          <li>
            매 차례 두 사람이 동시에 상대의 수식을 추측합니다. 추측은 참이 아니어도 됩니다. 둘 다 내면 칸마다 신호가 켜집니다:
            <span className="dot s-g" /> 그 자리에 있음 <span className="dot s-y" /> 다른 자리에 있음 <span className="dot s-r" /> 없음.
          </li>
          <li>같은 문자를 정답보다 많이 넣으면 초록을 먼저 칠하고, 남은 개수만큼 앞에서부터 노랑, 나머지는 빨강입니다.</li>
          <li>먼저 9칸을 모두 초록으로 만들면 이깁니다. 같은 차례에 둘 다 맞히면 무승부이고 다시 합니다.</li>
        </ul>
      </details>
    </div>
  );
}
