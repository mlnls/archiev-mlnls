"use client";

import { useEffect, useState } from "react";
import { RequireAdmin } from "@/components/RequireAdmin";
import { api } from "@/lib/client";
import { describeAgent, placeOf, type VisitsResponse } from "@/lib/visits";

const RANGES = [1, 7, 30, 90] as const;

const time = (iso: string) =>
  new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso));

const shortUrl = (url: string) => {
  try {
    const u = new URL(url);
    return u.hostname.replace(/^www\./, "") + (u.pathname === "/" ? "" : u.pathname);
  } catch {
    return url;
  }
};

function Visits() {
  const [days, setDays] = useState<number>(7);
  const [bots, setBots] = useState(false);
  const [me, setMe] = useState(false);
  const [data, setData] = useState<VisitsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const qs = new URLSearchParams({ days: String(days), bots: bots ? "1" : "0", me: me ? "1" : "0" });
    api<VisitsResponse>(`/admin/visits?${qs}`).then(setData).catch((e: Error) => setError(e.message));
  }, [days, bots, me]);

  const peak = Math.max(1, ...(data?.stats.byDay.map((d) => d.views) ?? []));

  return (
    <main className="page visits">
      <header className="visits-head">
        <h1 className="page-title">방문자</h1>
        <p className="page-lead">이력서(mlnl.cloud)와 블로그에 들어온 기록입니다. 180일 동안 보관합니다.</p>
        <div className="visits-filters">
          <div className="seg" role="group" aria-label="기간">
            {RANGES.map((d) => (
              <button key={d} type="button" aria-pressed={days === d} onClick={() => setDays(d)}>
                {d === 1 ? "오늘" : `${d}일`}
              </button>
            ))}
          </div>
          <label className="check"><input type="checkbox" checked={bots} onChange={(e) => setBots(e.target.checked)} /> 봇 포함</label>
          <label className="check"><input type="checkbox" checked={me} onChange={(e) => setMe(e.target.checked)} /> 내 방문 포함</label>
        </div>
      </header>

      {error && <p className="error" role="alert">{error}</p>}
      {data && !data.geoReady && (
        <p className="visits-note">{data.geoDownloading ? "위치 DB를 받는 중입니다. 잠시 뒤 새로고침하면 위치가 채워집니다." : "위치 DB가 아직 없어 위치를 비워 둡니다."}</p>
      )}

      {data && (
        <>
          <section className="visits-cards" aria-label="요약">
            <div><span>방문자 (IP)</span><b>{data.stats.uniqueIps.toLocaleString()}</b></div>
            <div><span>페이지뷰</span><b>{data.stats.total.toLocaleString()}</b></div>
          </section>

          {data.stats.byDay.length > 1 && (
            <section className="visits-box" aria-label="날짜별">
              <h2>날짜별</h2>
              <ol className="bars">
                {data.stats.byDay.map((d) => (
                  <li key={d.day} title={`${d.day} · 방문자 ${d.visitors} · 페이지뷰 ${d.views}`}>
                    <span className="bar" style={{ height: `${(d.views / peak) * 100}%` }} />
                    <span className="bar-label">{d.day.slice(5).replace("-", ".")}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <div className="visits-grid">
            <section className="visits-box">
              <h2>위치</h2>
              <ol className="rank">
                {data.stats.byPlace.map((p, i) => (
                  <li key={i}><span>{placeOf(p) || "알 수 없음"}</span><b>{p.visitors}</b></li>
                ))}
              </ol>
            </section>
            <section className="visits-box">
              <h2>페이지</h2>
              <ol className="rank">
                {data.stats.byPath.map((p) => (
                  <li key={`${p.site}${p.path}`}><span><em>{p.site === "blog" ? "블로그" : "이력서"}</em> {p.path}</span><b>{p.views}</b></li>
                ))}
              </ol>
            </section>
            <section className="visits-box">
              <h2>유입 경로</h2>
              {data.stats.byReferrer.length ? (
                <ol className="rank">
                  {data.stats.byReferrer.map((r) => (
                    <li key={r.referrer}><span title={r.referrer}>{shortUrl(r.referrer)}</span><b>{r.views}</b></li>
                  ))}
                </ol>
              ) : (
                <p className="empty">바깥에서 링크로 들어온 기록이 없습니다.</p>
              )}
            </section>
          </div>

          <section className="visits-box">
            <h2>최근 방문 <span className="count">{data.visits.length}</span></h2>
            {data.visits.length ? (
              <div className="table-wrap">
                <table className="visits-table">
                  <thead>
                    <tr><th>시각</th><th>IP</th><th>위치</th><th>페이지</th><th>유입</th><th>기기</th></tr>
                  </thead>
                  <tbody>
                    {data.visits.map((v) => (
                      <tr key={v.id}>
                        <td className="nowrap">{time(v.at)}</td>
                        <td className="mono">{v.ip}</td>
                        <td>{placeOf(v) || <span className="dim">—</span>}</td>
                        <td><em>{v.site === "blog" ? "블로그" : "이력서"}</em> {v.path}</td>
                        <td>{v.referrer ? <span title={v.referrer}>{shortUrl(v.referrer)}</span> : <span className="dim">—</span>}</td>
                        <td title={v.userAgent ?? ""}>
                          {describeAgent(v.userAgent)}
                          {v.bot && <span className="tag-bot">봇</span>}
                          {v.me && <span className="tag-me">나</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="empty">이 기간에는 방문 기록이 없습니다.</p>
            )}
          </section>

          <p className="visits-credit">
            위치는 IP로 추정한 값이라 실제와 다를 수 있습니다 · <a href={data.attribution.url} target="_blank" rel="noreferrer">{data.attribution.text}</a>
          </p>
        </>
      )}
    </main>
  );
}

export default function VisitsPage() {
  return <RequireAdmin><Visits /></RequireAdmin>;
}
