import type { CSSProperties } from "react";
import Link from "next/link";
import { formatShortDate } from "@/lib/client";
import { postPath, tagPath } from "@/lib/site";
import type { PostSummary } from "@/lib/types";
import { FirstPostLink } from "./FirstPostLink";
import { Cover } from "./Cover";

function Meta({ post }: { post: PostSummary }) {
  return (
    <div className="post-meta">
      <time dateTime={post.publishedAt ?? undefined}>{formatShortDate(post.publishedAt)}</time>
      <span>{post.readingMinutes}분</span>
    </div>
  );
}

function Tags({ tags }: { tags: string[] }) {
  if (!tags.length) return null;
  return (
    <ul className="chips" aria-label="태그">
      {tags.map((t) => <li key={t}>{t}</li>)}
    </ul>
  );
}

/** 글 카드: 썸네일(없으면 주제 색 판), 태그, 제목, 요약, 날짜 · 읽는 시간 */
function Card({ post, index }: { post: PostSummary; index: number }) {
  return (
    <li className="rise" style={{ "--i": index + 2 } as CSSProperties}>
      <Link href={postPath(post.slug)} className="card">
        <Cover post={post} eager={index < 4} />
        <div className="card-text">
          <Tags tags={post.tags} />
          <h3>{post.title}</h3>
          {post.summary ? <p>{post.summary}</p> : null}
          <Meta post={post} />
        </div>
      </Link>
    </li>
  );
}

/** 홈 맨 위의 가장 최근 글: 큰 썸네일과 함께 */
function Featured({ post }: { post: PostSummary }) {
  return (
    <Link href={postPath(post.slug)} className="featured rise" style={{ "--i": 1 } as CSSProperties}>
      <Cover post={post} eager className="featured-cover" />
      <div className="featured-text">
        <p className="featured-kicker">새 글</p>
        <h2>{post.title}</h2>
        {post.summary ? <p className="featured-sum">{post.summary}</p> : null}
        <Meta post={post} />
      </div>
    </Link>
  );
}

export function PostList({ posts, featured = false }: { posts: PostSummary[]; featured?: boolean }) {
  if (!posts.length) {
    return (
      <div className="empty">
        <p className="empty-title">아직 올린 글이 없어요</p>
        <p>렌더링, 성능, 배포를 겪으며 배운 것을 곧 정리해 올릴게요.</p>
        <FirstPostLink />
      </div>
    );
  }
  if (featured) return <Featured post={posts[0]!} />;
  return (
    <ol className="cards">
      {posts.map((p, i) => <Card key={p.id} post={p} index={i} />)}
    </ol>
  );
}

/** 주제를 알약 모양으로 한 줄에. 넘치면 옆으로 밀어서 봅니다 */
export function TagRow({ tags, current }: { tags: { tag: string; n: number }[]; current?: string }) {
  if (!tags.length) return null;
  return (
    <nav className="topics" aria-label="주제별로 보기">
      <ul>
        <li>
          <Link href="/" className="topic" aria-current={current ? undefined : "page"}>전체</Link>
        </li>
        {tags.map((t) => (
          <li key={t.tag}>
            <Link href={tagPath(t.tag)} className="topic" aria-current={current === t.tag ? "page" : undefined}>
              {t.tag}<span className="topic-count">{t.n}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
