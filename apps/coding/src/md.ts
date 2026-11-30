// 본문용 아주 작은 마크다운: 문단, "- " 목록, "|" 표, `코드`, **굵게**. 내용은 저장소 안의 글뿐입니다.
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function inline(s: string): string {
  return s
    .split("`")
    .map((part, i) => (i % 2 ? `<code>${esc(part)}</code>` : esc(part).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")))
    .join("");
}

function table(lines: string[]): string {
  const cells = (l: string) => l.replace(/^\||\|$/g, "").split("|").map((c) => inline(c.trim()));
  const [head = "", , ...body] = lines;
  const th = cells(head).map((c) => `<th>${c}</th>`).join("");
  const rows = body.map((l) => `<tr>${cells(l).map((c) => `<td>${c}</td>`).join("")}</tr>`).join("");
  return `<table><thead><tr>${th}</tr></thead><tbody>${rows}</tbody></table>`;
}

export function md(src: string): string {
  return src
    .split(/\n\s*\n/)
    .map((block) => {
      const lines = block.split("\n").filter((l) => l.trim());
      if (lines.every((l) => l.startsWith("- "))) return `<ul>${lines.map((l) => `<li>${inline(l.slice(2))}</li>`).join("")}</ul>`;
      if (lines.every((l) => l.startsWith("|"))) return table(lines);
      return `<p>${inline(lines.join(" "))}</p>`;
    })
    .join("");
}
