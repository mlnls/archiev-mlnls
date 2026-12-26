import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// @ts-expect-error 빌드 스크립트는 타입 없는 ESM 입니다
import { readCase, render, KINDS } from "../scripts/build-portfolio.mjs";
// @ts-expect-error 콘텐츠는 타입 없는 ESM 입니다
import { cases } from "../content/portfolio.mjs";

type Case = { no: string; slug: string; title: string; project: string };
type Part = { kind: string; slide: string; headline: string; lead: string; body: string };

const site = new URL("../site/", import.meta.url);
const read = (rel: string) => readFileSync(new URL(rel, site), "utf8");
const index = read("index.html");
const out = render() as Record<string, string>;
const all = cases as Case[];

describe("portfolio", () => {
  it("is generated from content/portfolio.mjs and up to date", () => {
    for (const [rel, html] of Object.entries(out)) expect(read(rel), rel).toBe(html);
    const dirs = readdirSync(new URL("portfolio/", site), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
    expect(dirs.sort()).toEqual(all.map((c) => c.slug).sort());
  });

  it("numbers cases in order without gaps", () => {
    expect(all.map((c) => c.no)).toEqual([...all.map((c) => c.no)].sort((a, b) => parseFloat(a) - parseFloat(b) || a.localeCompare(b)));
    expect(new Set(all.map((c) => c.slug)).size).toBe(all.length);
  });

  it("has a transcript for every slide image, and an image for every transcript", () => {
    for (const c of all) {
      const parts = readCase(c.slug) as Part[];
      expect(parts.length, c.slug).toBeGreaterThan(0);
      for (const p of parts) {
        expect(Object.keys(KINDS), `${c.slug} ${p.kind}`).toContain(p.kind);
        expect(p.body.length, `${c.slug} ${p.kind} 본문`).toBeGreaterThan(20);
      }
      const images = readdirSync(new URL(`portfolio/${c.slug}/`, site)).filter((n) => n.endsWith(".webp"));
      expect(images.sort(), c.slug).toEqual(parts.map((p) => `${p.slide}.webp`).sort());
    }
  });

  it("links from the CV to the portfolio and to real cases only", () => {
    expect(index).toContain('href="/portfolio/"');
    const linked = [...index.matchAll(/href="\/portfolio\/([\w-]+)\/"/g)].map((m) => m[1]);
    for (const slug of linked) expect(all.map((c) => c.slug)).toContain(slug);
    expect(index).not.toContain('href="/projects/');
  });

  it("lists every page in the sitemap", () => {
    const sitemap = out["sitemap.xml"];
    expect(sitemap).toContain("https://mlnl.site/portfolio/");
    for (const c of all) expect(sitemap).toContain(`https://mlnl.site/portfolio/${c.slug}/`);
  });

  for (const [rel, html] of Object.entries(out).filter(([k]) => k.endsWith(".html"))) {
    describe(rel, () => {
      it("has one h1, a canonical URL, a way back and valid JSON-LD", () => {
        expect(html.match(/<h1/g)).toHaveLength(1);
        expect(html).toContain(`<link rel="canonical" href="https://mlnl.site/${rel.replace(/index\.html$/, "")}">`);
        expect(html).toMatch(rel === "portfolio/index.html" ? /href="\/"/ : /href="\/portfolio\/"/);
        const raw = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)?.[1] ?? "";
        expect(JSON.parse(raw).author["@id"]).toBe("https://mlnl.site/#person");
      });

      it("shows images that exist, with alt text and a size", () => {
        for (const m of html.matchAll(/<img ([^>]*)>/g)) {
          expect(m[1]).toMatch(/alt="[^"]+"/);
          expect(m[1]).toMatch(/width="\d+" height="\d+"/);
          const src = /src="\/([^"]+)"/.exec(m[1])?.[1] ?? "";
          expect(existsSync(new URL(src, site)), src).toBe(true);
        }
      });

      it("links only to portfolio pages that exist", () => {
        for (const m of html.matchAll(/href="\/(portfolio\/(?:[\w-]+\/)?)"/g)) {
          expect(existsSync(new URL(`${m[1]}index.html`, site)), m[1]).toBe(true);
        }
      });

      it("does not publish a phone number or email", () => {
        expect(html).not.toMatch(/01[016789]-?\d{3,4}-?\d{4}/);
        expect(html).not.toMatch(/[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
      });
    });
  }
});
