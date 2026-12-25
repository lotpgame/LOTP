/**
 * Günlük dünya işi (vercel.json cron, 01:00 GMT): bekleyen bot şampiyonalarını oynatır; kimse girmese de dünya akar.
 * Zararsız ve tekrar güvenli: her şampiyona bir kez oynanır, yanıtta yalnız sayı döner. CRON_SECRET tanımlıysa zorunlu.
 */
import { NextResponse } from "next/server";
import { runBotNationals } from "@/server/botNationals";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) return new NextResponse("not found", { status: 404 });
  return NextResponse.json(await runBotNationals(45_000), { headers: { "Cache-Control": "no-store" } });
}
