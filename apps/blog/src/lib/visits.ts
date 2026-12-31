export interface Visit {
  id: number;
  at: string;
  site: "cv" | "blog";
  path: string;
  referrer: string | null;
  ip: string;
  userAgent: string | null;
  bot: boolean;
  me: boolean;
  country: string | null;
  region: string | null;
  city: string | null;
}

export interface VisitsResponse {
  days: number;
  stats: {
    total: number;
    uniqueIps: number;
    byDay: { day: string; views: number; visitors: number }[];
    byPlace: { country: string | null; city: string | null; views: number; visitors: number }[];
    byPath: { site: string; path: string; views: number }[];
    byReferrer: { referrer: string; views: number }[];
  };
  visits: Visit[];
  geoReady: boolean;
  geoDownloading: boolean;
  attribution: { text: string; url: string };
}

/** "대한민국 · 서울" 처럼. 나라 안에서 도시가 나라 이름과 같으면 한 번만 */
export function placeOf(p: { country: string | null; region?: string | null; city: string | null }): string {
  const parts = [p.country, p.city ?? p.region ?? null].filter((x): x is string => Boolean(x));
  return [...new Set(parts)].join(" · ");
}

/** 사용자 에이전트를 "Mac · Chrome" 정도로 줄입니다 */
export function describeAgent(ua: string | null): string {
  if (!ua) return "알 수 없음";
  const os = /iPhone|iPad/.test(ua)
    ? "iOS"
    : /Android/.test(ua)
      ? "Android"
      : /Mac OS X|Macintosh/.test(ua)
        ? "Mac"
        : /Windows/.test(ua)
          ? "Windows"
          : /Linux/.test(ua)
            ? "Linux"
            : "";
  const browser = /KAKAOTALK/i.test(ua)
    ? "카카오톡"
    : /NAVER\(inapp|Whale/i.test(ua)
      ? "네이버"
      : /Edg\//.test(ua)
        ? "Edge"
        : /SamsungBrowser/.test(ua)
          ? "삼성 인터넷"
          : /Chrome\//.test(ua)
            ? "Chrome"
            : /Firefox\//.test(ua)
              ? "Firefox"
              : /Safari\//.test(ua)
                ? "Safari"
                : "";
  const named = [os, browser].filter(Boolean).join(" · ");
  return named || ua.slice(0, 40);
}
