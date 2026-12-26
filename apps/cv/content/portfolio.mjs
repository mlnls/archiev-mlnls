// 포트폴리오(/portfolio/...)의 원본입니다. Figma 「수산 포트폴리오」 슬라이드를 그대로 옮깁니다.
// 고친 뒤 `pnpm --filter @archiev/cv build` 로 site/portfolio 를 다시 만듭니다.
//
// 사례마다 슬라이드 그림은 site/portfolio/<slug>/<쪽 번호>.webp,
// 슬라이드 내용을 글로 옮긴 것은 content/cases/<slug>.md 에 `@@ problem|solution|process|result|intro` 로 나눠 씁니다.

export const themes = [
  {
    no: "01",
    title: "프론트엔드",
    cases: [
      { no: "1.1", slug: "cache-by-data", title: "데이터마다 다른 갱신 주기", project: "제주이어드림" },
      { no: "1.2", slug: "seo-first-html", title: "검색엔진이 읽을 수 있는 첫 화면", project: "로백스 홈페이지" },
      { no: "1.3", slug: "lighthouse-72-99", title: "72점이던 첫 화면 성능을 99점으로", project: "법조인대관" },
      { no: "1.4", slug: "real-user-ip", title: "진짜 사용자 IP를 백엔드까지", project: "제주이어드림" },
    ],
  },
  {
    no: "02",
    title: "업무 자동화",
    cases: [
      { no: "2.1", slug: "jira-ticket-flow", title: "티켓 하나로 이어지는 업무", project: "벽촌 사내" },
      { no: "2.2", slug: "bc-cli", title: "어느 프로젝트든 같은 구조로", project: "벽촌 사내" },
      { no: "2.3", slug: "monorepo", title: "레포 네 개를 한곳에서 관리", project: "마켓:D" },
      { no: "2.4", slug: "ota", title: "앱 스토어 심사 없이 내보내는 수정", project: "마켓:D" },
    ],
  },
  {
    no: "03",
    title: "인프라 자동화",
    cases: [
      { no: "3.1", slug: "vpn-deploy", title: "VPN 서버에 머지 한 번으로 배포", project: "법조인대관" },
      { no: "3.2", slug: "autoscaling", title: "몰릴 때만 늘어나는 서버", project: "제주이어드림" },
      { no: "3.3", slug: "legacy-php", title: "레거시 사이트를 팀 컨벤션으로 마이그레이션", project: "수자원기술" },
    ],
  },
  {
    no: "04",
    title: "기타",
    cases: [
      { no: "4.1", slug: "php-rce", title: "패치 전에 먼저 막은 취약점", project: "수자원기술" },
      { no: "4.2", slug: "push-in-store", title: "매장에서 찾은 알림 오류", project: "마켓:D" },
      { no: "4.3", slug: "supabase", title: "Supabase로 직접 다뤄 본 DB와 권한", project: "AWS SAA 모의고사 플랫폼" },
      { no: "4.4", slug: "ga4-report", title: "GA4로 정리한 고객사 보고 자료", project: "법조인대관" },
    ],
  },
];

/** 모든 사례를 순서대로, 속한 주제와 함께 */
export const cases = themes.flatMap((t) => t.cases.map((c) => ({ ...c, theme: t })));
