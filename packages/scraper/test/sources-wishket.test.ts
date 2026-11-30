import { normalizeProfile, scoreJob, type Profile } from "@archiev/core";
import LZString from "lz-string";
import { describe, expect, it } from "vitest";
import profileJson from "../../../data/profile.example.json";
import { parseWishketDetail, parseWishketList, relativeDeadline, wishketListUrl } from "../src/sources/wishket";

// 2026-11-30 15:38 KST. 카드의 "8시간 21분 전"은 오늘 자정 직전 마감입니다
const NOW = new Date("2026-11-30T15:38:00+09:00");

const card = (body: string) => `<div class="project-info-box"><div class="project-info-box-wrapper">${body}</div></div>`;

// 실제 응답(2026-11)의 카드 마크업을 줄인 것
const TASK = card(`
<section class="project-organic-info">
  <div class="project-status-label recruiting-status mb12"><div class="status-mark recruiting-mark">모집 중</div></div>
  <a href="https://project.wishket.com/project/159822/"
     class="subtitle-2-medium project-link "><p class="subtitle-1-half-medium mb10">의료 영상 AI 분석 프로그램 개발</p></a>
  <div class="project-core-info mb10">
    <p class="budget body-1 text700">
      예상 금액
      <span class="body-1-medium">협의 후 결정</span>
    </p>
    <p class="term body-1 text700">예상 기간<span class="body-1-medium">90일</span></p>
  </div>
  <div class="project-classification-info mb32">
    <p class="project-category-or-role body-2 text700">개발 · 기획</p>
    <p class="project-field body-2 text700">웹 외 3개</p>
    <p class="project-field-subcategory body-2 text700">AI 모델 구축 외 2개</p>
  </div>
  <div class="project-minor-info">
    <div class="status-mark project-type-mark with-img"><img class="project-type-mark-img" src="/x.svg">외주</div>
    <div class="project-skills-info">
      <span class="skill-chip body-3 text600">React Native</span>
      <span class="skill-chip body-3 text600">Node.js</span>
    </div>
    <p class="body-3 text500 location-data"><img src='/loc.png'>서울특별시 강남구</p>
    <p class="body-3 text300 start-recruitment-data"> · 등록일자 2026.11.24.</p>
  </div>
</section>
<section class="proposal-and-client-info"><div class="proposal-info">
  <p class="info-detail body-2 mb8 text600"><img src='/i4.png'>
    마감 <span class="body-2-medium text600">1주 1일 전</span>
  </p>
  <p class="info-detail body-2 text600"><img src='/i3.png'>
    지원자 <span class="body-2-medium text600">78명</span>
  </p>
</div></section>`);

const TERM = card(`
<section class="project-organic-info">
  <a class="subtitle-2-medium project-link" href="https://project.wishket.com/project/159900/"><p class="subtitle-1-half-medium mb10">커머스 어드민 프론트엔드 고도화</p></a>
  <div class="project-core-info mb10">
    <p class="budget body-1 text700">월 금액 <span class="body-1-medium">7,000,000원 <span class="body-2-medium">/월</span></span></p>
    <p class="term body-1 text700">예상 기간<span class="body-1-medium">180일</span></p>
    <p class="launch-date body-1 text700">근무 시작일 <span class="body-1-medium">2026.12.15.</span></p>
  </div>
  <div class="project-classification-info mb32">
    <p class="project-category-or-role body-2 text700">프론트엔드 개발자</p>
    <p class="project-level body-2 text700">미드 레벨 외 1개</p>
  </div>
  <div class="project-minor-info">
    <div class="status-mark project-type-mark with-img"><img class="project-type-mark-img" src="/t.svg"/>기간제</div>
    <div class="project-skills-info"><span class="skill-chip body-3 text600">React · 3년 이상</span> <span class="skill-chip body-3 text600">TypeScript · 경력 무관</span></div>
    <p class="body-3 text500 location-data"><img src="/loc.png"/>경기도 성남시 분당구</p>
    <p class="body-3 text300 start-recruitment-data">· 등록일자 2026.11.30.</p>
  </div>
</section>
<section class="proposal-and-client-info"><div class="proposal-info">
  <p class="info-detail body-2 mb8 text600"><img src="/i4.png"/>마감 <span class="body-2-medium text600">8시간 21분 전</span></p>
  <p class="info-detail body-2 text600"><img src="/i3.png"/>지원자 <span class="body-2-medium text600">비공개</span></p>
</div></section>`);

const DESIGN = card(`
<a class="subtitle-2-medium project-link" href="https://project.wishket.com/project/159901/"><p>브랜드 리뉴얼 디자인</p></a>
<p class="project-category-or-role body-2 text700">디자인 · 기획</p>
<p class="project-field body-2 text700">웹</p>
<div class="status-mark project-type-mark with-img">외주</div>`);

const UIUX = card(`
<a class="subtitle-2-medium project-link" href="https://project.wishket.com/project/159902/"><p>앱 UI/UX 디자인</p></a>
<p class="project-category-or-role body-2 text700">UI/UX 디자이너</p>
<div class="status-mark project-type-mark with-img">기간제</div>`);

const ARCHITECT = card(`
<a class="subtitle-2-medium project-link" href="https://project.wishket.com/project/159903/"><p>차세대 시스템 설계</p></a>
<p class="project-category-or-role body-2 text700">AA (애플리케이션 아키텍트)</p>
<div class="status-mark project-type-mark with-img">기간제</div>`);

const DETAIL = `<html><head>
<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite","name":"위시켓"}</script>
</head><body><div hidden id="S:e"><script type="application/ld+json">{"@context":"https://schema.org","@type":"JobPosting","title":"의료 영상 AI 분석 프로그램 개발 전문가","description":"[프로젝트 개요]\\n- 초음파 영상으로 AI 모델을 학습시켜 이상 여부를 판별하는 프로그램을 개발합니다.\\n- 웹 인터페이스와 관리자 페이지를 React로 구축합니다.","datePosted":"2026-11-24","validThrough":"2026-12-08T23:59","employmentType":"CONTRACTOR"}</script></div></body></html>`;

describe("wishketListUrl", () => {
  it("compresses the open-only, newest-first filter the way the site does", () => {
    const d = new URL(wishketListUrl(3)).searchParams.get("d")!;
    expect(LZString.decompressFromBase64(d)).toBe("ecd=True&srt=new&page=3");
  });
});

describe("relativeDeadline", () => {
  it.each([
    ["1주 1일 전", "2026-12-08T14:59:59.000Z"],
    ["4일 8시간 전", "2026-12-04T14:59:59.000Z"],
    ["8시간 21분 전", "2026-11-30T14:59:59.000Z"],
    ["1주 전", "2026-12-07T14:59:59.000Z"],
  ])("%s", (text, iso) => {
    expect(relativeDeadline(text, NOW)).toBe(iso);
  });

  it("uses the KST date even when UTC is still the previous day", () => {
    // 2026-12-01 08:00 KST = 2026-11-30 23:00 UTC
    expect(relativeDeadline("3일 15시간 전", new Date("2026-12-01T08:00:00+09:00"))).toBe("2026-12-04T14:59:59.000Z");
  });

  it("returns null when there is nothing to read", () => {
    expect(relativeDeadline("", NOW)).toBeNull();
    expect(relativeDeadline("마감", NOW)).toBeNull();
  });
});

describe("parseWishketList", () => {
  const { jobs, seen } = parseWishketList(TASK + TERM + DESIGN + UIUX + ARCHITECT, NOW);

  it("keeps development roles from both project types and drops design or planning only", () => {
    expect(seen).toBe(5);
    expect(jobs.map((j) => j.id)).toEqual(["wishket:159822", "wishket:159900", "wishket:159903"]);
  });

  it("reads a task-based (외주) card", () => {
    expect(jobs[0]).toMatchObject({
      source: "wishket",
      externalId: "159822",
      url: "https://project.wishket.com/project/159822/",
      title: "의료 영상 AI 분석 프로그램 개발",
      company: "위시켓 외주",
      location: "서울특별시 강남구",
      categories: ["개발", "기획", "웹", "AI 모델 구축"],
      techStacks: ["React Native", "Node.js"],
      employmentType: "외주",
      salaryText: "금액 협의 (90일)",
      deadline: "2026-12-08T14:59:59.000Z",
      alwaysOpen: false,
      postedAt: "2026-11-23T15:00:00.000Z",
      tags: ["지원자 78명"],
      description: null,
    });
  });

  it("reads a term-based (기간제) card and strips per-skill career notes", () => {
    expect(jobs[1]).toMatchObject({
      company: "위시켓 기간제",
      location: "경기도 성남시 분당구",
      categories: ["프론트엔드 개발자"],
      techStacks: ["React", "TypeScript"],
      employmentType: "기간제 · 미드 레벨",
      salaryText: "월 7,000,000원 (180일)",
      deadline: "2026-11-30T14:59:59.000Z",
      tags: ["근무 시작 2026-12-15", "지원자 비공개"],
    });
  });

  it("scores with the existing matcher (프론트엔드 트랙, 선호 지역)", () => {
    const profile = normalizeProfile(profileJson as unknown as Profile);
    const m = scoreJob(profile, jobs[1]!, { now: NOW });
    expect(m.track).toBe("frontend");
    expect(m.excluded).toBe(false);
    expect(m.breakdown.location).toBe(5);
  });
});

describe("parseWishketDetail", () => {
  it("fills the public description and exact deadline from JobPosting JSON-LD", () => {
    const [base] = parseWishketList(TASK, NOW).jobs;
    const job = parseWishketDetail(base!, DETAIL);
    expect(job.deadline).toBe("2026-12-08T14:59:00.000Z");
    expect(job.postedAt).toBe("2026-11-23T15:00:00.000Z");
    expect(job.description?.responsibilities).toContain("React로 구축합니다");
    expect(job.description?.qualifications).toBeUndefined();
  });

  it("leaves the job alone when the page has no JobPosting", () => {
    const [base] = parseWishketList(TASK, NOW).jobs;
    expect(parseWishketDetail(base!, "<html></html>")).toBe(base);
  });
});
