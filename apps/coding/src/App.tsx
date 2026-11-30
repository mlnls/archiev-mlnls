import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import { drills, findDrill, parts, tasks } from "./content";
import { md } from "./md";
import { Playground, TaskView } from "./Practice";
import { useSolved } from "./progress";
import { boot } from "./runner";

const SITE = "파이썬 코테 손풀기";

function navigate(to: string) {
  history.pushState(null, "", to);
  dispatchEvent(new PopStateEvent("popstate"));
}

function usePath() {
  const [path, setPath] = useState(location.pathname + location.hash);
  useEffect(() => {
    const on = () => setPath(location.pathname + location.hash);
    addEventListener("popstate", on);
    return () => removeEventListener("popstate", on);
  }, []);
  return path;
}

function Link({ to, className, children }: { to: string; className?: string; children: ReactNode }) {
  function onClick(e: MouseEvent<HTMLAnchorElement>) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    navigate(to);
  }
  return (
    <a href={to} className={className} onClick={onClick}>
      {children}
    </a>
  );
}

function Home() {
  const solved = useSolved();
  const doneCount = tasks.filter((t) => solved[t.id]).length;
  const next = drills.find((d) => d.tasks.some((t) => !solved[t.id]));

  function random() {
    const pool = tasks.filter((t) => !solved[t.id]);
    const pick = (pool.length ? pool : tasks)[Math.floor(Math.random() * (pool.length || tasks.length))]!;
    navigate(`/d/${pick.drill.id}#${pick.id}`);
  }

  useEffect(() => {
    document.title = SITE;
  }, []);

  return (
    <>
      <header className="intro">
        <h1>{SITE}</h1>
        <p>
          풀이는 떠오르는데 코드로 안 옮겨질 때를 위한 연습장입니다. 2차원 배열 만들기, 딕셔너리로 세기, 여러 기준으로 정렬하기처럼 손이 먼저
          나가야 하는 동작을 <strong>개념 하나, 예시 하나, 문제 한두 개</strong>로 잘게 나눴습니다. 파이썬은 이 브라우저에서 바로 돌고, 채점도
          여기서 합니다.
        </p>
        <p className="muted small">
          {tasks.length}문제 중 {doneCount}문제를 풀었습니다. 기록은 이 브라우저에만 남습니다.
        </p>
        <div className="actions">
          {next ? (
            <Link to={`/d/${next.id}`} className="btn primary">
              {doneCount ? "이어서 하기" : "처음부터 시작"}
            </Link>
          ) : null}
          <button type="button" className="btn" onClick={random}>
            아무 문제나
          </button>
          <Link to="/sheet" className="btn">
            외울 코드 모음
          </Link>
        </div>
      </header>
      {parts.map((part, i) => {
        const partTasks = part.drills.flatMap((d) => d.tasks);
        const partDone = partTasks.filter((t) => solved[t.id]).length;
        return (
          <section className="part" key={part.id}>
            <h2>
              <span className="num">{String(i + 1).padStart(2, "0")}</span>
              {part.title}
              {part.week ? <span className="chip">스터디 {part.week}주차</span> : null}
              <span className="part-count muted">
                {partDone}/{partTasks.length}
              </span>
            </h2>
            <p className="muted part-intro">{part.intro}</p>
            <ul className="drills">
              {part.drills.map((d) => {
                const done = d.tasks.filter((t) => solved[t.id]).length;
                const all = d.tasks.length > 0 && done === d.tasks.length;
                return (
                  <li key={d.id}>
                    <span className={all ? "check on" : "check"} aria-hidden="true" />
                    <Link to={`/d/${d.id}`}>{d.title}</Link>
                    <span className="muted small">{d.tasks.length ? `${done}/${d.tasks.length}` : "읽기"}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </>
  );
}

function DrillPage({ id, hash }: { id: string; hash: string }) {
  const drill = findDrill(id);

  useEffect(() => {
    boot().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!drill) return;
    document.title = `${drill.title} · ${SITE}`;
    const target = hash ? document.getElementById(hash.slice(1)) : null;
    if (target) target.scrollIntoView();
    else scrollTo(0, 0);
  }, [drill, hash]);

  if (!drill) return <NotFound />;
  const i = drills.indexOf(drill);
  const prev = drills[i - 1];
  const next = drills[i + 1];

  return (
    <article className="drill">
      <p className="crumb muted small">
        <Link to="/">목록</Link> / {drill.part.title}
      </p>
      <h1>{drill.title}</h1>
      <div className="prose" dangerouslySetInnerHTML={{ __html: md(drill.body) }} />
      {drill.example ? <Playground key={drill.id} code={drill.example} stdin={drill.stdin} /> : null}
      {drill.tasks.map((task, n) => (
        <TaskView key={task.id} task={task} n={n + 1} />
      ))}
      <nav className="pager" aria-label="이전, 다음 개념">
        {prev ? (
          <Link to={`/d/${prev.id}`}>
            <span className="muted small">이전</span>
            {prev.title}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link to={`/d/${next.id}`} className="next">
            <span className="muted small">다음</span>
            {next.title}
          </Link>
        ) : null}
      </nav>
    </article>
  );
}

function Sheet() {
  useEffect(() => {
    document.title = `외울 코드 모음 · ${SITE}`;
    scrollTo(0, 0);
  }, []);
  return (
    <article className="sheet">
      <p className="crumb muted small">
        <Link to="/">목록</Link>
      </p>
      <h1>외울 코드 모음</h1>
      <p className="muted">각 개념의 예시만 모았습니다. 시험 전에 훑어보고, 하나씩 가린 채 다시 쳐 보세요.</p>
      {parts.map((part) => (
        <section key={part.id}>
          <h2>{part.title}</h2>
          {part.drills
            .filter((d) => d.example)
            .map((d) => (
              <div className="sheet-item" key={d.id}>
                <h3>
                  <Link to={`/d/${d.id}`}>{d.title}</Link>
                </h3>
                <pre>{d.example}</pre>
              </div>
            ))}
        </section>
      ))}
    </article>
  );
}

function NotFound() {
  return (
    <div className="center">
      <p>없는 페이지입니다.</p>
      <Link to="/" className="btn">
        목록으로
      </Link>
    </div>
  );
}

export function App() {
  const path = usePath();
  const [pathname = "/", hash = ""] = path.split(/(?=#)/);
  let page: ReactNode;
  if (pathname === "/") page = <Home />;
  else if (pathname === "/sheet") page = <Sheet />;
  else if (pathname.startsWith("/d/")) page = <DrillPage id={pathname.slice(3)} hash={hash} />;
  else page = <NotFound />;

  return (
    <>
      <div className="site-bar">
        <div className="site-bar-in">
          <Link to="/" className="wordmark">
            <b>mlnl</b>
            <span className="wm-path">/coding</span>
            <i className="wm-cursor" aria-hidden="true" />
          </Link>
          <Link to="/sheet" className="bar-link">
            외울 코드
          </Link>
        </div>
      </div>
      <main className="wrap">{page}</main>
    </>
  );
}
