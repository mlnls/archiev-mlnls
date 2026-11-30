// 1:1 대전 방. 서버 메모리에만 있고(재시작하면 사라짐), 끝난 판의 결과만 DB에 남깁니다.
// 진행: waiting(상대 기다림) → setup(각자 비밀 수식) → play(같은 차례에 둘 다 추측) → over
import { randomInt } from "node:crypto";
import { checkEquation, isGuess, signals, solved, type Signal } from "../shared/rules";
import type { User } from "./store";

export type Phase = "waiting" | "setup" | "play" | "over";
type Guess = { guess: string; signals: Signal[] };
type Player = { id: number; name: string; secret: string | null; guesses: Guess[]; pending: string | null; rematch: boolean };
type Result = { winner: number | null; reason: "solved" | "draw" | "forfeit" };
type Listener = (view: RoomView) => void;

export type RoomView = {
  code: string;
  /** 방이 바뀔 때마다 1씩 늘어납니다. 화면은 이보다 오래된 상태를 버립니다(POST 응답과 SSE가 엇갈려 와도) */
  rev: number;
  phase: Phase;
  round: number;
  you: { name: string; secret: string | null; guesses: Guess[]; pending: string | null; rematch: boolean };
  opp: { name: string; ready: boolean; guesses: { signals: Signal[] }[]; submitted: boolean; online: boolean; rematch: boolean } | null;
  result: { outcome: "win" | "lose" | "draw"; reason: Result["reason"]; oppSecret: string | null } | null;
};

export class RoomError extends Error {
  constructor(public status: 400 | 403 | 404 | 409, message: string) {
    super(message);
  }
}

type Room = { code: string; rev: number; phase: Phase; round: number; players: Player[]; result: Result | null; touched: number; listeners: Map<number, Set<Listener>> };

// 헷갈리는 글자(0 O 1 I L)를 뺀 다섯 자리 방 코드
const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const IDLE_MS = 2 * 60 * 60_000;

export type Finish = (room: { players: { id: number; name: string; guesses: number }[]; winner: number | null }) => void;

export class Rooms {
  #rooms = new Map<string, Room>();
  constructor(private onFinish: Finish = () => {}, private now: () => number = Date.now) {}

  create(user: User): string {
    let code = "";
    do code = Array.from({ length: 5 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join("");
    while (this.#rooms.has(code));
    this.#rooms.set(code, { code, rev: 0, phase: "waiting", round: 0, players: [this.#player(user)], result: null, touched: this.now(), listeners: new Map() });
    return code;
  }

  join(code: string, user: User) {
    const room = this.#get(code);
    if (room.players.some((p) => p.id === user.id)) return;
    if (room.players.length >= 2) throw new RoomError(409, "이미 두 사람이 있는 방입니다");
    room.players.push(this.#player(user));
    room.phase = "setup";
    this.#changed(room);
  }

  view(code: string, userId: number): RoomView {
    const room = this.#get(code);
    const me = this.#me(room, userId);
    const opp = room.players.find((p) => p.id !== userId) ?? null;
    const r = room.result;
    return {
      code,
      rev: room.rev,
      phase: room.phase,
      round: room.round,
      you: { name: me.name, secret: me.secret, guesses: me.guesses, pending: me.pending, rematch: me.rematch },
      opp: opp && {
        name: opp.name,
        ready: opp.secret !== null,
        guesses: opp.guesses.map((g) => ({ signals: g.signals })),
        submitted: opp.pending !== null,
        online: (room.listeners.get(opp.id)?.size ?? 0) > 0,
        rematch: opp.rematch,
      },
      result: r && {
        outcome: r.winner === null ? "draw" : r.winner === userId ? "win" : "lose",
        reason: r.reason,
        oppSecret: opp?.secret ?? null,
      },
    };
  }

  setSecret(code: string, userId: number, secret: string) {
    const room = this.#get(code);
    const me = this.#me(room, userId);
    if (room.phase !== "setup") throw new RoomError(409, "지금은 수식을 정하는 차례가 아닙니다");
    if (me.secret) throw new RoomError(409, "이미 수식을 정했습니다");
    const check = checkEquation(secret);
    if (!check.ok) throw new RoomError(400, check.reason);
    me.secret = secret;
    if (room.players.length === 2 && room.players.every((p) => p.secret)) {
      room.phase = "play";
      room.round = 1;
    }
    this.#changed(room);
  }

  /** 둘 다 내면 한꺼번에 판정합니다. 한 사람만 맞히면 승리, 같은 차례에 둘 다 맞히면 무승부(재경기) */
  guess(code: string, userId: number, guess: string) {
    const room = this.#get(code);
    const me = this.#me(room, userId);
    if (room.phase !== "play") throw new RoomError(409, "지금은 추측할 차례가 아닙니다");
    if (!isGuess(guess)) throw new RoomError(400, "9칸을 숫자와 기호로 채워 주세요");
    if (me.pending) throw new RoomError(409, "이번 차례에 이미 냈습니다. 상대를 기다려 주세요");
    me.pending = guess;
    const [a, b] = room.players as [Player, Player];
    if (a.pending && b.pending) {
      for (const [p, o] of [[a, b], [b, a]] as const) p.guesses.push({ guess: p.pending!, signals: signals(p.pending!, o.secret!) });
      a.pending = b.pending = null;
      const aWin = solved(a.guesses.at(-1)!.signals);
      const bWin = solved(b.guesses.at(-1)!.signals);
      if (aWin || bWin) this.#finish(room, aWin && bWin ? null : aWin ? a.id : b.id, aWin && bWin ? "draw" : "solved");
      else room.round++;
    }
    this.#changed(room);
  }

  /** 끝난 뒤 둘 다 누르면 새 판(수식부터 다시) */
  rematch(code: string, userId: number) {
    const room = this.#get(code);
    const me = this.#me(room, userId);
    if (room.phase !== "over") throw new RoomError(409, "아직 판이 끝나지 않았습니다");
    if (room.players.length < 2) throw new RoomError(409, "상대가 나갔습니다");
    me.rematch = true;
    if (room.players.every((p) => p.rematch)) {
      for (const p of room.players) Object.assign(p, { secret: null, guesses: [], pending: null, rematch: false });
      Object.assign(room, { phase: "setup", round: 0, result: null });
    }
    this.#changed(room);
  }

  /** 진행 중에 나가면 기권. 기다리는 방에서 나가면 방을 닫습니다 */
  leave(code: string, userId: number) {
    const room = this.#get(code);
    this.#me(room, userId);
    if (room.phase === "waiting") {
      this.#rooms.delete(code);
      return;
    }
    const opp = room.players.find((p) => p.id !== userId);
    if ((room.phase === "setup" || room.phase === "play") && opp) this.#finish(room, opp.id, "forfeit");
    room.players = room.players.filter((p) => p.id !== userId);
    if (!room.players.length) this.#rooms.delete(code);
    else this.#changed(room);
  }

  listen(code: string, userId: number, fn: Listener) {
    const room = this.#get(code);
    this.#me(room, userId);
    const set = room.listeners.get(userId) ?? new Set();
    set.add(fn);
    room.listeners.set(userId, set);
    this.#changed(room);
    return () => {
      if (!set.delete(fn)) return;
      if (this.#rooms.has(code)) this.#changed(room);
    };
  }

  /** 오래 아무도 건드리지 않은 방을 치웁니다 */
  sweep() {
    const t = this.now();
    for (const [code, room] of this.#rooms) if (t - room.touched > IDLE_MS) this.#rooms.delete(code);
  }

  get size() {
    return this.#rooms.size;
  }

  #player(user: User): Player {
    return { id: user.id, name: user.username, secret: null, guesses: [], pending: null, rematch: false };
  }

  #get(code: string): Room {
    const room = this.#rooms.get(String(code).toUpperCase());
    if (!room) throw new RoomError(404, "없거나 닫힌 방입니다");
    return room;
  }

  #me(room: Room, userId: number): Player {
    const me = room.players.find((p) => p.id === userId);
    if (!me) throw new RoomError(403, "이 방의 참가자가 아닙니다");
    return me;
  }

  #finish(room: Room, winner: number | null, reason: Result["reason"]) {
    room.phase = "over";
    room.result = { winner, reason };
    this.onFinish({ players: room.players.map((p) => ({ id: p.id, name: p.name, guesses: p.guesses.length })), winner });
  }

  #changed(room: Room) {
    room.touched = this.now();
    room.rev++;
    for (const [uid, set] of room.listeners) {
      if (!set.size || !room.players.some((p) => p.id === uid)) continue;
      const v = this.view(room.code, uid);
      for (const fn of set) fn(v);
    }
  }
}
