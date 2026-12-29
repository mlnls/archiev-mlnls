import Link from "next/link";

/** 파란 둥근 칸 안에 한 붓으로 그린 m, 옆에 mlnl. 파비콘(app/icon.svg)과 같은 모양 */
export function Logo() {
  return (
    <Link href="/" className="logo" aria-label="mlnl 블로그 처음으로">
      <svg className="logo-mark" viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
        <rect width="28" height="28" rx="8.5" fill="var(--accent)" />
        <path d="M7.5 19.5v-6.2a3.2 3.2 0 0 1 6.4 0v6.2m0-6.2a3.2 3.2 0 0 1 6.4 0v6.2" fill="none" stroke="var(--accent-ink)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="logo-text">mlnl<span className="logo-sub">blog</span></span>
    </Link>
  );
}
