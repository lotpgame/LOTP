import { NextResponse, type NextRequest } from "next/server";
import { currentUser, signInTestAccount } from "@/server/careerService";
import { isTestAccount, testAccountEmail, testKeyMatches, testLoginEnabled } from "@/server/testLogin";

export const dynamic = "force-dynamic";

const notFound = () => new NextResponse("not found", { status: 404 });
const NO_STORE = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

/** Test hesabı seçme formu. Test hesabında oturum açıkken anahtar yeniden sorulmaz (iki hesap arasında geçiş). */
export async function GET() {
  if (!testLoginEnabled(process.env.TEST_LOGIN_KEY)) return notFound();
  const inside = isTestAccount((await currentUser())?.email);
  const key = inside ? "" : `<p><label>Anahtar<br><input type="password" name="key" required autocomplete="off" style="font-size:16px;padding:8px;width:100%"></label></p>`;
  return new NextResponse(
    `<!doctype html><html lang="tr"><meta name="viewport" content="width=device-width"><title>Test girişi</title>
<body style="font-family:system-ui;max-width:360px;margin:48px auto;padding:0 16px"><h1 style="font-size:20px">Test girişi</h1>
<form method="post">${key}<button name="who" value="1" style="padding:12px">Test 1</button> <button name="who" value="2" style="padding:12px">Test 2</button></form></body></html>`,
    { headers: NO_STORE },
  );
}

export async function POST(req: NextRequest) {
  const expected = process.env.TEST_LOGIN_KEY;
  if (!testLoginEnabled(expected)) return notFound();
  const form = await req.formData();
  const email = testAccountEmail(String(form.get("who") ?? ""));
  const allowed = isTestAccount((await currentUser())?.email) || testKeyMatches(String(form.get("key") ?? ""), expected);
  if (!email || !allowed) {
    await new Promise((r) => setTimeout(r, 1000)); // deneme-yanılmayı yavaşlat
    return notFound();
  }
  await signInTestAccount(email);
  return NextResponse.redirect(new URL("/", req.nextUrl.origin), 303);
}
