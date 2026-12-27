import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isReadingPage } from "@/app/ReadingPages";
import { HABERLER } from "@/app/haberler/haberler";
import sitemap from "@/app/sitemap";

describe("okuma sayfaları", () => {
  it("'yan çevir' ekranı yalnız oyun sayfalarında çıkar", () => {
    for (const p of ["/eskrim", "/eskrim/flore", "/haberler/dostluk-maci", "/sss", "/gizlilik"]) expect(isReadingPage(p)).toBe(true);
    for (const p of ["/", "/giris", "/kariyer", "/kariyer/klasman", "/turnuva/1", "/dostluk/1", "/eskrimci"]) expect(isReadingPage(p)).toBe(false);
  });

  it("site haritasındaki her adresin sayfası var ve hepsi okuma sayfası", () => {
    const paths = sitemap().map((e) => new URL(e.url).pathname).filter((p) => p !== "/");
    expect(new Set(paths).size).toBe(paths.length);
    for (const p of paths) {
      expect(isReadingPage(p), p).toBe(true);
      const dir = p.startsWith("/haberler/") ? "/haberler/[slug]" : p;
      expect(existsSync(`src/app${dir}/page.tsx`), p).toBe(true);
    }
  });

  it("haberler yeniden eskiye sıralı", () => {
    const dates = HABERLER.map((h) => h.date);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it("rehberdeki çizimlerin dosyaları var", () => {
    for (const p of ["", "/flore", "/epe", "/kilic", "/paratlar"])
      for (const [, src] of readFileSync(`src/app/eskrim${p}/page.tsx`, "utf8").matchAll(/src: "([^"]+)"/g))
        expect(existsSync(`public/img/pist/${src}.webp`), src).toBe(true);
  });
});
