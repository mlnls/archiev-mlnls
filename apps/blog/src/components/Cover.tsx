import type { CSSProperties } from "react";
import type { PostSummary } from "@/lib/types";
import { Thumb } from "./Thumb";

/** 커버가 없는 글도 목록에서 눈에 들어오게, 주제마다 정해진 색 판을 깝니다 */
const PALETTES: [string, string][] = [
  ["#3b5bfd", "#7a93ff"],
  ["#0fa968", "#5fd3a0"],
  ["#ff7a2f", "#ffb36b"],
  ["#7b5cff", "#b49cff"],
  ["#f0457a", "#ff92b1"],
  ["#0e9fb7", "#5fd0e0"],
];

function pick(key: string) {
  // FNV-1a: 짧은 태그끼리도 색이 고르게 갈립니다
  let h = 2166136261;
  for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return PALETTES[h % PALETTES.length] ?? PALETTES[0]!;
}

export function Cover({ post, eager, className = "" }: { post: PostSummary; eager: boolean; className?: string }) {
  const label = post.tags[0] ?? "글";
  const [a, b] = pick(label);
  const style = { "--a": a, "--b": b } as CSSProperties;
  return (
    <div className={`cover ${className}`.trim()} style={style} aria-hidden="true">
      <span className="cover-label">{label}</span>
      {post.coverImage ? <Thumb src={post.coverImage} eager={eager} className="cover-img" /> : null}
    </div>
  );
}
