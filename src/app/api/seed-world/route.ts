// Admin: dünya botlarını tohumla (kullanıcı 30.11). Gizli anahtarla korunur (FEEDBACK_ADMIN_KEY, geri bildirim/istatistik ile aynı).
// Kullanım: https://.../api/seed-world?key=SENIN_ANAHTARIN
// Her çağrı en çok birkaç şehir doldurur (timeout olmasın). Yanıt { created, cities, done }.
// done:false ise AYNI URL'i TEKRAR çağır → kaldığı yerden devam eder. Idempotent: çifte bot üretmez, canlı veriye dokunmaz.
import { NextResponse } from "next/server";
import { seedWorldBots } from "@/server/careerService";

export const dynamic = "force-dynamic";
export const maxDuration = 60; // Vercel: mümkünse uzun çalış (plan izin verirse). seedWorldBots zaten ~7 sn bütçeyle döner.

export async function GET(req: Request) {
  const key = new URL(req.url).searchParams.get("key");
  const adminKey = process.env.FEEDBACK_ADMIN_KEY;
  if (!adminKey || key !== adminKey) return new NextResponse("not found", { status: 404 });
  const res = await seedWorldBots({ budgetMs: 7000 });
  return NextResponse.json(res);
}
