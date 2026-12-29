import { connection } from "next/server";
import { JsonLd } from "@/components/JsonLd";
import { PostList, TagRow } from "@/components/PostList";
import { fetchPosts, fetchTags } from "@/lib/api";
import { siteGraph } from "@/lib/jsonld";
import { CV_URL } from "@/lib/site";

export default async function HomePage() {
  await connection();
  const [{ items }, tags] = await Promise.all([fetchPosts(), fetchTags()]);
  return (
    <main className="list-page">
      <JsonLd data={siteGraph()} />
      <header className="home-hero rise">
        <p className="home-kicker">mlnl 블로그</p>
        <h1>
          렌더링, 성능, 배포를
          <br />
          직접 겪으며 정리한 글
        </h1>
        <p>
          프론트엔드 개발자 오승민이 씁니다. <a href={CV_URL}>소개 보기</a>
        </p>
      </header>
      <PostList posts={items.slice(0, 1)} featured />
      {items.length > 1 && (
        <section className="all-posts" aria-labelledby="all-posts">
          <h2 id="all-posts" className="section-title">
            지난 글 <span>{items.length - 1}</span>
          </h2>
          <TagRow tags={tags} />
          <PostList posts={items.slice(1)} />
        </section>
      )}
    </main>
  );
}
