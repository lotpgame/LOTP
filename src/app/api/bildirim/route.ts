/**
 * Saat başı bildirim işi (vercel.json cron, 06–21 GMT). Tekrar güvenli: aynı haber bir oyuncuya bir kez gider; yanıtta
 * yalnız sayı döner. CRON_SECRET tanımlıysa zorunlu.
 */
import { NextResponse } from "next/server";
import { notifyEveryone } from "@/server/pushService";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) return new NextResponse("not found", { status: 404 });
  return NextResponse.json(await notifyEveryone(45_000), { headers: { "Cache-Control": "no-store" } });
}
