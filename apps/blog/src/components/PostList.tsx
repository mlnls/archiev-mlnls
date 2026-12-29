import Link from "next/link";
import { formatShortDate } from "@/lib/client";
import { postPath, tagPath } from "@/lib/site";
import type { PostSummary } from "@/lib/types";
import { FirstPostLink } from "./FirstPostLink";
import { Thumb } from "./Thumb";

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

/** 글 한 줄: 태그, 제목, 요약, 날짜 · 읽는 시간. 커버가 있으면 오른쪽에 */
function Row({ post, eager }: { post: PostSummary; eager: boolean }) {
  return (
    <li>
      <Link href={postPath(post.slug)} className="row">
        <div className="row-text">
          <Tags tags={post.tags} />
          <h2>{post.title}</h2>
          {post.summary ? <p>{post.summary}</p> : null}
          <Meta post={post} />
        </div>
        {post.coverImage ? <Thumb src={post.coverImage} eager={eager} /> : null}
      </Link>
    </li>
  );
}

/** 홈 맨 위의 가장 최근 글. 커버가 없으면 글자만 크게 */
function Featured({ post }: { post: PostSummary }) {
  return (
    <Link href={postPath(post.slug)} className={post.coverImage ? "featured has-cover" : "featured"}>
      <div className="featured-text">
        <p className="featured-kicker">새 글</p>
        <h2>{post.title}</h2>
        {post.summary ? <p className="featured-sum">{post.summary}</p> : null}
        <Meta post={post} />
      </div>
      {post.coverImage ? <Thumb src={post.coverImage} eager className="featured-img" /> : null}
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
  const [first, ...rest] = posts;
  const list = featured ? rest : posts;
  return (
    <>
      {featured && first ? <Featured post={first} /> : null}
      {list.length > 0 && (
        <ol className="rows">
          {list.map((p, i) => <Row key={p.id} post={p} eager={i < 3} />)}
        </ol>
      )}
    </>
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
