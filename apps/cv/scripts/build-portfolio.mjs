// content/portfolio.mjs + content/cases/<slug>.md + site/portfolio/<slug>/<쪽>.webp
//   → site/portfolio/index.html (목차) + site/portfolio/<slug>/index.html (사례) + site/sitemap.xml
//
//   node scripts/build-portfolio.mjs          파일을 씁니다
//   import { render } from ...                { "portfolio/<slug>/index.html": html, ... } 만 돌려줍니다 (테스트용)
import { writeFileSync, mkdirSync, readdirSync, readFileSync, rmSync, existsSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import hljs from "highlight.js/lib/core";
import apache from "highlight.js/lib/languages/apache";
import bash from "highlight.js/lib/languages/bash";
import diff from "highlight.js/lib/languages/diff";
import ini from "highlight.js/lib/languages/ini";
import javascript from "highlight.js/lib/languages/javascript";
import json from "highlight.js/lib/languages/json";
import markdownLang from "highlight.js/lib/languages/markdown";
import php from "highlight.js/lib/languages/php";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import yaml from "highlight.js/lib/languages/yaml";

import { themes, cases } from "../content/portfolio.mjs";

// 방문 기록 신호. 이력서 첫 화면(site/index.html)과 같은 줄입니다
const VISIT = `  <script>navigator.sendBeacon && navigator.sendBeacon("https://blog.mlnl.site/api/visit", JSON.stringify({ path: location.pathname, referrer: document.referrer }));</script>`;

for (const [name, lang] of Object.entries({ apache, bash, diff, ini, javascript, json, markdown: markdownLang, php, typescript, xml, yaml })) hljs.registerLanguage(name, lang);

/** 코드 블록 언어: ```<키> <파일 이름> → [화면에 보일 이름, highlight.js 언어 (없으면 색 없이)] */
const LANGS = {
  ts: ["TypeScript", "typescript"],
  tsx: ["TSX", "typescript"],
  js: ["JavaScript", "javascript"],
  yaml: ["YAML", "yaml"],
  bash: ["Bash", "bash"],
  markdown: ["Markdown", "markdown"],
  apache: ["Apache", "apache"],
  caddyfile: ["Caddyfile", null],
  html: ["HTML", "xml"],
  ini: ["INI", "ini"],
  php: ["PHP", "php"],
  diff: ["Diff", "diff"],
  json: ["JSON", "json"],
  text: ["Text", null],
};

/** 슬라이드 종류: @@ 뒤에 쓰는 이름 → 화면에 보일 이름 */
export const KINDS = { intro: "소개", problem: "문제", solution: "해결", process: "과정", result: "결과" };

const SITE = "https://mlnl.site";
const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "site");
const casesDir = join(here, "..", "content", "cases");

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function codeBlock(info, code) {
  const [key = "", ...rest] = info.trim().split(/\s+/);
  const lang = LANGS[key];
  if (!lang) throw new Error(`코드 블록 언어를 적어 주세요: \`\`\`${info} (${Object.keys(LANGS).join(", ")})`);
  const [label, hl] = lang;
  const body = hl ? hljs.highlight(code, { language: hl }).value : esc(code);
  const file = rest.join(" ");
  return `<div class="code"><div class="code-head">${file ? `<span class="file">${esc(file)}</span>` : "<span></span>"}<span class="lang">${label}</span></div><pre><code>${body}</code></pre></div>`;
}

/** `코드`, **강조**, ~~취소선~~, [글자](주소) 만 지원하는 한 줄 마크업 */
export function inline(text) {
  return esc(text)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
    .replace(/~~([^~]+)~~/g, "<s>$1</s>")
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, href) => `<a href="${href}"${/^https?:/.test(href) ? ' rel="noopener"' : ""}>${t}</a>`);
}

/** 작은 마크다운: 문단(줄바꿈 유지), - · 1. 목록(들여 쓴 줄은 한 단계 아래 목록), > 인용, ```언어 파일이름 코드, | 표 */
export function markdown(src) {
  const lines = src.split("\n");
  const html = [];
  let i = 0;
  const take = (re) => {
    const got = [];
    while (i < lines.length && re.test(lines[i])) got.push(lines[i++]);
    return got;
  };
  const list = (tag, marker) => {
    // 중간에 코드 블록이 끼어 목록이 끊겨도 번호가 이어지게 첫 번호를 start 로 둡니다
    const start = tag === "ol" ? Number(/^(\d+)\./.exec(lines[i])[1]) : 1;
    const items = [];
    for (const l of take(new RegExp(`^(${marker}|\\s+(- |\\d+\\. ))`))) {
      if (/^\s/.test(l)) (items.at(-1).sub ??= []).push(l.trim().replace(/^(- |\d+\. )/, ""));
      else items.push({ text: l.replace(new RegExp(`^${marker}`), "") });
    }
    return `<${tag}${start > 1 ? ` start="${start}"` : ""}>${items.map((it) => `<li>${inline(it.text)}${it.sub ? `<ul>${it.sub.map((s) => `<li>${inline(s)}</li>`).join("")}</ul>` : ""}</li>`).join("")}</${tag}>`;
  };
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    if (line.startsWith("```")) {
      const body = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) body.push(lines[i++]);
      i++;
      html.push(codeBlock(line.slice(3), body.join("\n")));
      continue;
    }
    if (/^- /.test(line)) { html.push(list("ul", "- ")); continue; }
    if (/^\d+\. /.test(line)) { html.push(list("ol", "\\d+\\. ")); continue; }
    if (line.startsWith("> ")) {
      html.push(`<blockquote><p>${take(/^> /).map((l) => inline(l.slice(2))).join("<br>")}</p></blockquote>`);
      continue;
    }
    if (line.startsWith("|")) {
      const rows = take(/^\|/).map((l) => l.replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
      const [head, , ...body] = rows;
      html.push(
        `<div class="table"><table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>${body
          .map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`)
          .join("")}</tbody></table></div>`,
      );
      continue;
    }
    // 문단: 빈 줄이나 다른 블록이 나올 때까지, 줄바꿈은 그대로 살립니다
    const para = take(/^(?!\s*$|```|- |\d+\. |> |\|)/);
    html.push(`<p>${para.map(inline).join("<br>")}</p>`);
  }
  return html.join("\n          ");
}

/**
 * content/cases/<slug>.md 를 `@@ <종류>` 줄로 나눕니다. 각 부분은 맨 위에 slide · headline · lead 줄, 빈 줄 뒤에 본문입니다.
 * → [{ kind, slide, headline, lead, body }]
 */
export function readCase(slug) {
  const file = join(casesDir, `${slug}.md`);
  if (!existsSync(file)) throw new Error(`content/cases/${slug}.md 가 없습니다`);
  const parts = [];
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const m = /^@@ (\w+)\s*$/.exec(line);
    if (m) {
      if (!KINDS[m[1]]) throw new Error(`${slug}.md: 모르는 슬라이드 종류 "@@ ${m[1]}" (${Object.keys(KINDS).join(", ")})`);
      parts.push({ kind: m[1], lines: [] });
    } else if (parts.length) parts.at(-1).lines.push(line);
  }
  return parts.map(({ kind, lines }) => {
    const meta = {};
    let k = 0;
    for (; k < lines.length; k++) {
      const f = /^(slide|headline|lead): (.*)$/.exec(lines[k]);
      if (!f) break;
      meta[f[1]] = f[2].trim();
    }
    for (const key of ["slide", "headline", "lead"]) if (!meta[key]) throw new Error(`${slug}.md @@ ${kind}: "${key}:" 줄이 없습니다`);
    return { kind, ...meta, body: lines.slice(k).join("\n").trim() };
  });
}

/** WebP 헤더에서 가로 · 세로를 읽습니다 (VP8 · VP8L · VP8X) */
function webpSize(file) {
  const b = readFileSync(file);
  const kind = b.toString("ascii", 12, 16);
  if (kind === "VP8X") return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === "VP8L") {
    const n = b.readUInt32LE(21);
    return [1 + (n & 0x3fff), 1 + ((n >> 14) & 0x3fff)];
  }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}

function head({ title, description, url, image, jsonld }) {
  return `<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="article">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">${image ? `
  <meta property="og:image" content="${image}">` : ""}
  <meta property="og:locale" content="ko_KR">
  <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#101113" media="(prefers-color-scheme: dark)">
  <link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
  <link rel="stylesheet" href="/style.css">
  <script type="application/ld+json">
  ${JSON.stringify(jsonld, null, 2).replace(/\n/g, "\n  ")}
  </script>
</head>`;
}

function indexPage() {
  const url = `${SITE}/portfolio/`;
  const description = `프론트엔드 · 업무 자동화 · 인프라 자동화에서 맡은 일을 문제, 해결, 결과 순서로 정리한 사례 ${cases.length}개입니다.`;
  const sections = themes
    .map(
      (t) => `<section class="theme" aria-labelledby="t${t.no}">
      <h2 id="t${t.no}"><span class="no">${t.no}</span>${esc(t.title)}</h2>
      <ol class="list">
        ${t.cases
          .map(
            (c) => `<li>
          <span class="no">${c.no}</span>
          <div><a class="ti" href="/portfolio/${c.slug}/">${esc(c.title)}</a> <span class="mt">${esc(c.project)}</span></div>
        </li>`,
          )
          .join("\n        ")}
      </ol>
    </section>`,
    )
    .join("\n    ");
  return `${head({
    title: "포트폴리오 | 오승민",
    description,
    url,
    jsonld: {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": `${url}#page`,
      url,
      name: "오승민 포트폴리오",
      inLanguage: "ko",
      author: { "@id": `${SITE}/#person` },
      hasPart: cases.map((c) => ({ "@id": `${SITE}/portfolio/${c.slug}/#case` })),
    },
  })}
<body>
  <main class="doc">
    <nav class="back" aria-label="이동"><a href="/">← 오승민 이력</a></nav>
    <header>
      <h1>포트폴리오</h1>
      <p class="lead">${esc(description)}</p>
    </header>
    ${sections}
  </main>
${VISIT}
</body>
</html>
`;
}

function casePage(c, k) {
  const url = `${SITE}/portfolio/${c.slug}/`;
  const parts = readCase(c.slug);
  const prev = cases[k - 1];
  const next = cases[k + 1];
  const description = `${c.theme.title} · ${c.project}. ${parts[0].headline} — ${parts[0].lead}`;
  const slides = parts
    .map((p) => {
      const file = join(root, "portfolio", c.slug, `${p.slide}.webp`);
      if (!existsSync(file)) throw new Error(`site/portfolio/${c.slug}/${p.slide}.webp 가 없습니다`);
      const [w, h] = webpSize(file);
      const src = `/portfolio/${c.slug}/${p.slide}.webp`;
      return `<section class="slide" aria-labelledby="${p.kind}">
        <h2 id="${p.kind}"><span class="tag">${KINDS[p.kind]}</span>${esc(p.headline)}</h2>
        <p class="slide-lead">${inline(p.lead)}</p>
        <figure><a href="${src}"><img src="${src}" width="${w}" height="${h}" alt="${esc(`${c.no} ${c.title} · ${KINDS[p.kind]}: ${p.headline}`)}" loading="lazy" decoding="async"></a></figure>
        <details>
          <summary>슬라이드 내용을 글로 읽기</summary>
          ${markdown(p.body)}
        </details>
      </section>`;
    })
    .join("\n      ");
  return `${head({
    title: `${c.no} ${c.title} | 오승민 포트폴리오`,
    description,
    url,
    image: `${SITE}/portfolio/${c.slug}/${parts[0].slide}.webp`,
    jsonld: {
      "@context": "https://schema.org",
      "@type": "Article",
      "@id": `${url}#case`,
      url,
      headline: `${c.no} ${c.title}`,
      description,
      image: `${SITE}/portfolio/${c.slug}/${parts[0].slide}.webp`,
      inLanguage: "ko",
      author: { "@id": `${SITE}/#person` },
      isPartOf: { "@id": `${SITE}/portfolio/#page` },
    },
  })}
<body>
  <main class="doc wide">
    <nav class="back" aria-label="이동"><a href="/portfolio/">← 포트폴리오</a></nav>
    <header>
      <p class="kicker">${c.theme.no} ${esc(c.theme.title)} · ${esc(c.project)}</p>
      <h1><span class="no">${c.no}</span>${esc(c.title)}</h1>
    </header>
    <article class="post">
      ${slides}
    </article>
    <nav class="pager" aria-label="이전 · 다음 사례">${prev ? `<a href="/portfolio/${prev.slug}/">← ${prev.no} ${esc(prev.title)}</a>` : `<a href="/portfolio/">← 목차</a>`}${
      next ? `<a href="/portfolio/${next.slug}/">${next.no} ${esc(next.title)} →</a>` : `<a href="/portfolio/">목차 →</a>`
    }</nav>
  </main>
${VISIT}
</body>
</html>
`;
}

export function render() {
  const out = { "portfolio/index.html": indexPage() };
  cases.forEach((c, k) => {
    out[`portfolio/${c.slug}/index.html`] = casePage(c, k);
  });
  const urls = [`${SITE}/`, `${SITE}/portfolio/`, ...cases.map((c) => `${SITE}/portfolio/${c.slug}/`)];
  out["sitemap.xml"] = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc></url>`).join("\n")}
</urlset>
`;
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // 목록에서 뺀 사례의 폴더가 남지 않게 지웁니다
  const dir = join(root, "portfolio");
  const keep = new Set(cases.map((c) => c.slug));
  if (existsSync(dir)) for (const name of readdirSync(dir)) if (statSync(join(dir, name)).isDirectory() && !keep.has(name)) rmSync(join(dir, name), { recursive: true });
  const out = render();
  for (const [rel, html] of Object.entries(out)) {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), html);
  }
  console.log(`${Object.keys(out).length}개 파일을 만들었습니다.`);
}
