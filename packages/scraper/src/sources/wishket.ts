import * as cheerio from "cheerio";
// lz-string은 CommonJS라 Node ESM에서 이름 있는 import가 안 됩니다
import LZString from "lz-string";
import { makeJobId, type NormalizedJob } from "@archiev/core";
import { fetchHtml, fetchJson, sleep } from "../http";
import { cleanText, envFlag, isTechRole, kstToIso, type SourceAdapter, type SourceContext } from "./types";

/**
 * 위시켓 (wishket.com) - 외주·기간제 프로젝트
 * 프로젝트 찾기 화면이 쓰는 엔드포인트입니다. (2026-11 확인)
 *   목록: https://www.wishket.com/project/?d=<필터>
 *         X-Requested-With 헤더를 붙이면 {result: 카드 HTML, count} JSON이 옵니다. 페이지당 10건.
 *         필터는 "ecd=True&srt=new&page=2" 같은 문자열을 LZString.compressToBase64로 압축한 값입니다.
 *   상세: https://project.wishket.com/project/{id}/  (schema.org JobPosting JSON-LD에 공개 본문과 마감일)
 *
 * 분야 필터(c=development)는 외주만 걸러 주고 기간제(프론트엔드·인프라 역할 등)는 빠지므로,
 * 모집 중인 프로젝트를 전부 읽은 뒤 개발 역할만 남깁니다. 전체가 100여 건이라 SCRAPE_MAX_PAGES와 상관없이 끝까지 읽습니다.
 * robots.txt가 /project/를 허용하고 Crawl-delay 5를 요구하므로 요청 사이를 5초 이상 띄웁니다.
 * 로그인해야 보이는 본문은 가져오지 않습니다.
 */

const WEB = "https://www.wishket.com";
const DETAIL = "https://project.wishket.com/project";
const PAGE_SIZE = 10;
const MAX_PAGES = 30;
const CRAWL_DELAY_MS = 5_000;

const wait = (ctx: SourceContext) => sleep(Math.max(ctx.delayMs, CRAWL_DELAY_MS));

/** 모집 중(ecd)만, 최신 등록순(srt=new)으로. 정렬을 고정해야 페이지를 넘겨도 겹치거나 빠지지 않습니다 */
export function wishketListUrl(page: number): string {
  const filter = `ecd=True&srt=new&page=${page}`;
  return `${WEB}/project/?d=${encodeURIComponent(LZString.compressToBase64(filter))}`;
}

/** "웹 외 3개" → "웹" */
const dropMore = (s: string) => s.replace(/\s*외\s*\d+개$/, "").trim();

/** 개발 역할인지. 외주는 "개발 · 디자인"처럼 분야가, 기간제는 "프론트엔드 개발자"처럼 역할이 옵니다 */
function isDevRole(roles: string[]): boolean {
  return roles.some((r) => isTechRole(r) || /아키텍트|architect/i.test(r));
}

/** "1주 1일 전", "4일 8시간 전", "8시간 21분 전" → 그날 23:59:59 (KST). 위시켓 마감은 모두 그날 자정 직전입니다 */
export function relativeDeadline(text: string, now: Date): string | null {
  if (!/전/.test(text)) return null;
  const weeks = Number(/(\d+)\s*주/.exec(text)?.[1] ?? 0);
  const days = Number(/(\d+)\s*일/.exec(text)?.[1] ?? 0);
  if (!weeks && !days && !/시간|분/.test(text)) return null;
  const kstToday = new Date(now.getTime() + 9 * 3_600_000);
  kstToday.setUTCDate(kstToday.getUTCDate() + weeks * 7 + days);
  return kstToIso(kstToday.toISOString().slice(0, 10));
}

/** "예상 금액 5,000,000원" / "월 금액 9,000,000원 /월" / "예상 금액 협의 후 결정" */
function budgetText(raw: string): string | null {
  if (/협의/.test(raw)) return "금액 협의";
  const amount = /([\d,]+\s*원)/.exec(raw)?.[1]?.replace(/\s/g, "");
  if (!amount) return null;
  return /^\s*월/.test(raw) ? `월 ${amount}` : amount;
}

const dotDate = (s: string) => {
  const m = /(\d{4})\.(\d{1,2})\.(\d{1,2})/.exec(s);
  return m ? `${m[1]}-${m[2]!.padStart(2, "0")}-${m[3]!.padStart(2, "0")}` : null;
};

/** 카드 HTML에서 개발 역할 프로젝트만 꺼냅니다. seen은 거르기 전 카드 수입니다 */
export function parseWishketList(html: string, now = new Date()): { jobs: NormalizedJob[]; seen: number } {
  const $ = cheerio.load(html);
  const jobs: NormalizedJob[] = [];
  const cards = $(".project-info-box");
  cards.each((_, el) => {
    const card = $(el);
    const text = (sel: string) => card.find(sel).first().text().replace(/\s+/g, " ").trim();
    const link = card.find("a.project-link").first();
    const id = /\/project\/(\d+)/.exec(link.attr("href") ?? "")?.[1];
    const title = link.text().replace(/\s+/g, " ").trim();
    if (!id || !title) return;

    const roles = text(".project-category-or-role")
      .split("·")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!isDevRole(roles)) return;

    const type = text(".project-type-mark"); // 외주 | 기간제
    const level = dropMore(text(".project-level"));
    const fields = [text(".project-field"), text(".project-field-subcategory")].map(dropMore).filter(Boolean);
    const budget = budgetText(text(".budget"));
    const term = text(".term span");
    const launch = dotDate(text(".launch-date"));
    const location = [...new Set(text(".location-data").split(" ").filter(Boolean))].join(" ") || null;
    const info = card
      .find(".proposal-info .info-detail")
      .toArray()
      .map((p) => $(p).text().replace(/\s+/g, " ").trim());
    const deadlineRaw = info.find((s) => s.startsWith("마감"))?.replace(/^마감\s*/, "") ?? "";
    const applicants = info.find((s) => s.startsWith("지원자"));
    const posted = dotDate(text(".start-recruitment-data"));
    const deadline = relativeDeadline(deadlineRaw, now);

    jobs.push({
      id: makeJobId("wishket", id),
      source: "wishket",
      externalId: id,
      url: `${DETAIL}/${id}/`,
      title,
      // 클라이언트 이름은 가려져 있어("te******") 프로젝트 형태를 회사 칸에 둡니다
      company: type ? `위시켓 ${type}` : "위시켓",
      companyLogo: null,
      location,
      categories: [...new Set([...roles, ...fields])],
      techStacks: card
        .find(".skill-chip")
        .toArray()
        .map((c) => $(c).text().split("·")[0]!.trim())
        .filter(Boolean),
      minCareer: null,
      maxCareer: null,
      newcomer: false,
      employmentType: [type, level].filter(Boolean).join(" · ") || null,
      deadline,
      alwaysOpen: false,
      postedAt: posted ? kstToIso(`${posted}T00:00:00`) : null,
      salaryText: budget ? `${budget}${term ? ` (${term})` : ""}` : term || null,
      educationText: null,
      tags: [launch ? `근무 시작 ${launch}` : "", applicants ?? ""].filter(Boolean),
      description: null,
    });
  });
  return { jobs, seen: cards.length };
}

interface JobPostingLd {
  "@type"?: string;
  description?: string;
  datePosted?: string;
  validThrough?: string;
}

/** 상세 페이지의 JobPosting JSON-LD에서 공개 본문과 정확한 마감일을 채웁니다 */
export function parseWishketDetail(base: NormalizedJob, html: string): NormalizedJob {
  const $ = cheerio.load(html);
  let posting: JobPostingLd | undefined;
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const j = JSON.parse($(el).text()) as JobPostingLd;
      if (j["@type"] === "JobPosting") posting = j;
    } catch {
      // JSON-LD가 아닌 스크립트는 건너뜁니다
    }
  });
  if (!posting) return base;
  const text = cleanText(posting.description);
  return {
    ...base,
    deadline: kstToIso(posting.validThrough) ?? base.deadline,
    postedAt: posting.datePosted ? (kstToIso(`${posting.datePosted}T00:00:00`) ?? base.postedAt) : base.postedAt,
    // 공개된 부분은 프로젝트 개요·배경이라 '주요 업무'로 둡니다 (자격 요건 등은 로그인해야 보입니다)
    description: text ? { intro: null, responsibilities: text } : base.description,
  };
}

interface WishketListResponse {
  result?: string;
  count?: number;
}

const LIST_HEADERS = {
  "X-Requested-With": "XMLHttpRequest",
  Accept: "application/json, text/javascript, */*; q=0.01",
  Referer: `${WEB}/project/`,
};

export const wishket: SourceAdapter = {
  id: "wishket",
  enabled: (env) => envFlag(env.SOURCE_WISHKET, true),
  detailLimit: 60,
  async list(ctx) {
    const out = new Map<string, NormalizedJob>();
    const now = new Date();
    for (let page = 1; page <= MAX_PAGES; page++) {
      if (page > 1) await wait(ctx);
      const res = await fetchJson<WishketListResponse>(wishketListUrl(page), { headers: LIST_HEADERS });
      const { jobs, seen } = parseWishketList(res.result ?? "", now);
      for (const j of jobs) out.set(j.id, j);
      ctx.log(`  wishket p${page}: 개발 ${jobs.length}/${seen}건`);
      if (seen < PAGE_SIZE || page * PAGE_SIZE >= (res.count ?? 0)) break;
    }
    return [...out.values()];
  },
  async detail(job, ctx) {
    await wait(ctx);
    return parseWishketDetail(job, await fetchHtml(`${DETAIL}/${job.externalId}/`));
  },
};
