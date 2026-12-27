import type { MetadataRoute } from "next";
import { REHBER } from "./eskrim/parts";
import { HABERLER } from "./haberler/haberler";

// Herkese açık sayfaların haritası. Oyun (/kariyer) giriş arkasında olduğu için yok.
const BASE = "https://www.lotpgame.com";
const REHBER_GUNCEL = "2026-12-27"; // rehber metni değişince güncelle

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: BASE, priority: 1 },
    { url: `${BASE}/eskrim`, lastModified: REHBER_GUNCEL, priority: 0.9 },
    ...REHBER.map((b) => ({ url: `${BASE}${b.href}`, lastModified: REHBER_GUNCEL, priority: 0.8 })),
    { url: `${BASE}/haberler`, lastModified: HABERLER[0].date, priority: 0.8 },
    ...HABERLER.map((h) => ({ url: `${BASE}/haberler/${h.slug}`, lastModified: h.date, priority: 0.6 })),
    ...["/nasil-oynanir", "/hakkinda", "/sss"].map((r) => ({ url: `${BASE}${r}`, priority: 0.7 })),
    ...["/fiyatlandirma", "/kosullar", "/gizlilik", "/iade"].map((r) => ({ url: `${BASE}${r}`, priority: 0.3 })),
  ];
}
