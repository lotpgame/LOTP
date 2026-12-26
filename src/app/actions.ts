"use server";

/**
 * Server Actions — UI'nin çağırdığı sunucu fonksiyonları (Next 16). Kritik hesap sunucuda;
 * girdi Career Service içinde Zod ile doğrulanır (GDD güvenlik). Her aksiyon POST ile çalışır.
 */
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { LOCALE_COOKIE, LOCALES, type Locale } from "@/i18n";
import { TACTICS, type Tactic } from "@/engine/combat";
import { type TournamentLevel } from "@/engine/domain";
import { type TrainingType } from "@/engine/training";
import {
  advanceDay,
  advanceLiveStage,
  attendTournament,
  buyEquipment,
  discardEquipment,
  GameError,
  clearReport,
  clearAwayReport,
  clearTraitReport,
  currentPlayerCode,
  submitFeedback,
  createCareer,
  changeWeapon,
  getCategoryRanking,
  getNationalTeam,
  hasCareer,
  leaveLiveTournament,
  leaveTournament,
  playLiveMatch,
  registerTournament,
  resetCareer,
  claimNewYearGift,
  markWelcomeSeen,
  setTrainingPlan,
  signOut,
  submitTournamentTactic,
  unregisterTournament,
  watchRewardedAd,
} from "@/server/careerService";
import { cancelFriendly, offerFriendly, playFriendly, respondFriendly } from "@/server/friendlyService";
import { removePushSubscription, savePushSubscription } from "@/server/pushService";
import type { TacticSubmitResult } from "@/server/liveTournament";

export async function createCareerAction(formData: FormData): Promise<void> {
  if (await hasCareer()) redirect("/kariyer");
  try {
    await createCareer({
      firstName: String(formData.get("firstName") ?? ""),
      lastName: String(formData.get("lastName") ?? ""),
      gender: String(formData.get("gender") ?? ""),
      weapon: String(formData.get("weapon") ?? ""),
      profile: String(formData.get("profile") ?? ""),
      birthDate: String(formData.get("birthDate") ?? ""),
      country: String(formData.get("country") ?? ""), // 18-ülke: formdaki ülke seçimini ilet (yoksa Zod patlar)
      city: String(formData.get("city") ?? ""),
    });
  } catch (e) {
    // Girdi doğrulama (ör. uygunsuz/küfürlü ad, geçersiz alan) → landing'e dön + forma kaydır, mesaj göster.
    if (e instanceof ZodError) redirect("/?err=name#olustur");
    if (e instanceof GameError && e.code === "signin") redirect("/");
    throw e;
  }
  redirect("/kariyer?welcome=1"); // kayıt sonrası antrenör "hoş geldin" + ekipman hediyesi ekranı
}

/**
 * "Dünyaya yetiş" (M10): dünya saati gerçek zamanla akar; bu, kariyeri şimdiki dünya gününe kadar
 * otomatik ilerletir (antrenmanları uygular), uygun turnuva gününde durur (Katıl/Geç). Sayfa açılınca
 * otomatik tetiklenir — "Haftayı İlerle" butonu kalktı.
 */
export async function advanceDayAction(): Promise<void> {
  const result = await advanceDay(false);
  if (result.live) redirect("/turnuva/canli");
  revalidatePath("/kariyer", "layout"); // başlık (gün) + mevcut sayfa tazelensin
}

/** "Geç" — bugünkü turnuvaya katılmayıp o gün planındaki antrenmanı yapar, sonraki güne geçer. */
export async function skipDayAction(): Promise<void> {
  const result = await advanceDay(true);
  if (result.live) redirect("/turnuva/canli");
  revalidatePath("/kariyer", "layout");
}

/** Bugünkü turnuvaya katılır → turnuva ekranına geçer (B: /turnuva/[id], eski oturumlar /turnuva/canli). */
export async function attendTournamentAction(): Promise<void> {
  let result;
  try {
    result = await attendTournament();
  } catch (e) {
    if (e instanceof GameError) redirect(`/kariyer?err=${e.code}`);
    throw e;
  }
  if (result.tournamentId != null) redirect(`/turnuva/${result.tournamentId}`);
  if (result.live) redirect("/turnuva/canli");
  revalidatePath("/kariyer", "layout");
}

/** Branş (silah) değiştirir. Sunucuda kurallar yeniden doğrulanır; hata → antrenman sayfasına kod ile döner. */
export async function changeWeaponAction(formData: FormData): Promise<void> {
  try {
    await changeWeapon(String(formData.get("weapon") ?? ""));
  } catch (e) {
    if (e instanceof GameError) redirect(`/kariyer/antrenman?err=${e.code}`);
    throw e;
  }
  revalidatePath("/kariyer", "layout"); // silah/klasman/keskinlik değişti → başlık + sayfalar tazelensin
  redirect("/kariyer/antrenman?branch=ok");
}

/** Dostluk maçı işini çalıştırır: maç oynandıysa izleme ekranına, kural hatasında Kulüp sayfasına koduyla gider. */
async function runFriendly(job: () => Promise<{ matchId: number | null }>): Promise<void> {
  let matchId: number | null;
  try {
    ({ matchId } = await job());
  } catch (e) {
    if (e instanceof GameError) redirect(`/kariyer/kulup?err=${e.code}`);
    throw e;
  }
  revalidatePath("/kariyer", "layout"); // Denar + teklif listeleri
  if (matchId != null) redirect(`/dostluk/${matchId}`);
}

const friendlyId = (fd: FormData): number => {
  const raw = String(fd.get("id") ?? "");
  if (!/^\d{1,9}$/.test(raw)) throw new Error("Geçersiz teklif");
  return Number(raw);
};

/** Aynı ildeki bir sporcuya dostluk maçı teklif eder. */
export async function offerFriendlyAction(formData: FormData): Promise<void> {
  const code = String(formData.get("code") ?? "");
  // Kod biçimine bakılmaz: bot kodu şehir adı içerir ("AI-TR-Kocaeli-FEMALE-EPEE-3"). Bilinmeyen kod serviste "yok" sayılır.
  if (code.length > 120) redirect("/kariyer/kulup?err=friendly_not_ready");
  await runFriendly(() => offerFriendly(code));
}

export async function acceptFriendlyAction(formData: FormData): Promise<void> {
  const id = friendlyId(formData);
  await runFriendly(() => respondFriendly(id, true));
}

export async function declineFriendlyAction(formData: FormData): Promise<void> {
  const id = friendlyId(formData);
  await runFriendly(() => respondFriendly(id, false));
}

/** Dostluk maçının sıradaki periyodunu seçilen taktikle oynatır → ekranın yeni hali (maç yoksa null). */
export async function playFriendlyAction(id: number, periodNo: number, tactic: Tactic) {
  if (!Number.isInteger(id) || id < 1 || !Number.isInteger(periodNo) || !TACTICS.includes(tactic)) throw new Error("Geçersiz istek");
  return playFriendly(id, periodNo, tactic);
}

export async function cancelFriendlyAction(formData: FormData): Promise<void> {
  await cancelFriendly(friendlyId(formData));
  revalidatePath("/kariyer", "layout");
}

/** 7 günlük antrenman planını kaydeder (Pzt..Paz; her gün antrenman türü veya Dinlenme). */
export async function setTrainingPlanAction(formData: FormData): Promise<void> {
  const slots = ["slot0", "slot1", "slot2", "slot3", "slot4", "slot5", "slot6"].map(
    (s) => String(formData.get(s) ?? "REST") as TrainingType,
  );
  await setTrainingPlan(slots);
  revalidatePath("/kariyer/antrenman");
}

/** Gladius mağazasından ürün satın alır (Denar ile). Market kendi sayfasında (/kariyer/market). */
export async function buyEquipmentAction(formData: FormData): Promise<void> {
  try {
    await buyEquipment(String(formData.get("itemId") ?? ""));
  } catch (e) {
    if (e instanceof GameError) redirect(`/kariyer/market?err=${e.code}`);
    throw e;
  }
  revalidatePath("/kariyer/market");
  revalidatePath("/kariyer/ekipman"); // dolap da (kit değişti)
}

/**
 * Ödüllü reklam izlendi → +Denar. İstenmeden açılmaz; Market'teki "Denar" köşesinde oyuncu isteyerek çağırır.
 * Sonuç client bileşenine döner (bakiye + reklamın tekrar hazır olacağı zaman = cooldown), sayfa tazelenir.
 */
export async function watchAdAction(): Promise<
  { ok: true; balance: number; adReadyAtMs: number | null } | { ok: false; reason: string }
> {
  try {
    const r = await watchRewardedAd();
    revalidatePath("/kariyer/ekipman");
    return { ok: true, ...r };
  } catch (e) {
    if (e instanceof GameError) return { ok: false, reason: e.code };
    throw e;
  }
}

/** Mevcut oyuncunun lisans kodu — Paddle checkout customData için (ödeme bu oyuncuya bağlanır). İstemci çağırır. */
export async function getPlayerCodeAction(): Promise<string | null> {
  return currentPlayerCode();
}

/** Bir ekipman parçasını çöp atar (slot + o slottaki sıra). */
export async function discardEquipmentAction(formData: FormData): Promise<void> {
  const slot = String(formData.get("slot") ?? "");
  const index = Number(formData.get("index") ?? 0);
  if (!slot || !Number.isInteger(index) || index < 0) return;
  await discardEquipment(slot, index);
  revalidatePath("/kariyer/ekipman");
}

/** Canlı turnuvada sıradaki maçı seçilen taktikle oynar (GDD 18.22 — her maçın kendi taktiği). */
export async function playLiveMatchAction(formData: FormData): Promise<void> {
  const tactic = String(formData.get("tactic") ?? "") as Tactic;
  if (!TACTICS.includes(tactic)) throw new Error("Geçersiz taktik");
  await playLiveMatch(tactic);
  revalidatePath("/turnuva/canli");
}

/** Turnuva aşamalarını tek tek ilerletir (Devam / Elemeye Geç / Maça Geç ve 10 sn geri sayım). */
export async function advanceLiveStageAction(): Promise<void> {
  await advanceLiveStage();
  revalidatePath("/turnuva/canli");
}

/** Biten canlı turnuvadan kariyere döner (durum temizlenir). */
export async function leaveLiveTournamentAction(): Promise<void> {
  await leaveLiveTournament();
  redirect("/kariyer");
}

/** B Faz 2-3: canlı turnuvada sıradaki maç için taktik gönderir. Doğrulama/pencere/istek sınırı sunucuda. */
export async function submitLiveTacticAction(tournamentId: number, tactic: string): Promise<TacticSubmitResult> {
  const id = Number(tournamentId);
  if (!Number.isInteger(id) || id <= 0) return { ok: false, reason: "invalid" };
  const res = await submitTournamentTactic(id, String(tactic));
  if (res.ok) revalidatePath(`/turnuva/${id}`);
  return res;
}

/** Turnuva sayfasından kariyere döner; turnuva bittiyse ve bugünkü turnuvansa gün ilerler. */
export async function leaveTournamentAction(formData: FormData): Promise<void> {
  const id = Number(formData.get("tournamentId"));
  if (Number.isInteger(id) && id > 0) await leaveTournament(id);
  redirect("/kariyer");
}

/** Klasman filtresi: seçilen kategorinin sıralamasını döndürür (çok oyunculuda dolu, V1'de çoğu boş). */
export async function getCategoryRankingAction(
  categoryId: string,
  scope?: { continent?: string; country?: string },
) {
  if (!/^[A-Z0-9]+-[MF]-(FL|EPE|KIL)$/.test(categoryId)) throw new Error("Geçersiz kategori");
  if (scope?.country && !/^[A-Z]{2}$/.test(scope.country)) throw new Error("Geçersiz ülke");
  if (scope?.continent && !/^(EU|AS|AM|AF)$/.test(scope.continent)) throw new Error("Geçersiz kıta");
  return getCategoryRanking(categoryId, scope ?? {});
}

/** Milli takım filtresi: seçilen ülke ve kategorinin milli takımını (ilk 4 + overall) döndürür. */
export async function getNationalTeamAction(categoryId: string, country: string) {
  if (!/^[A-Z0-9]+-[MF]-(FL|EPE|KIL)$/.test(categoryId)) throw new Error("Geçersiz kategori");
  if (!/^[A-Z]{2}$/.test(country)) throw new Error("Geçersiz ülke");
  return getNationalTeam(categoryId, country);
}

export async function resetCareerAction(): Promise<void> {
  await resetCareer();
  redirect("/");
}

/** Karşılama ekranı kapatıldı → kalıcı olarak bir daha gösterme (WelcomeDialog'dan çağrılır). */
export async function markWelcomeSeenAction(): Promise<void> {
  await markWelcomeSeen();
}

/** Yılbaşı hediye paketini açar (bir kez). Sayfayı pencere kapanınca istemci tazeler; burada tazelenirse teşekkür ekranı kapanır. */
export async function claimNewYearGiftAction(): Promise<void> {
  await claimNewYearGift();
}

/** Bu telefonu/tarayıcıyı bildirimlere kaydeder (girdi serviste doğrulanır). */
export async function savePushAction(input: unknown): Promise<boolean> {
  return savePushSubscription(input);
}

export async function removePushAction(endpoint: string): Promise<void> {
  if (typeof endpoint === "string" && endpoint.length <= 1000) await removePushSubscription(endpoint);
}

/** Oturumu kapatır. */
export async function signOutAction(): Promise<void> {
  await signOut();
  redirect("/");
}

/** M10.2: Yaklaşan turnuvaya önceden taktikle kaydolur. */
export async function registerTournamentAction(formData: FormData): Promise<void> {
  const worldDay = Number(formData.get("worldDay"));
  const level = String(formData.get("level") ?? "") as TournamentLevel;
  const tactic = String(formData.get("tactic") ?? "BALANCED") as Tactic;
  if (!TACTICS.includes(tactic)) throw new Error("Geçersiz taktik");
  try {
    await registerTournament(worldDay, level, tactic);
  } catch (e) {
    if (e instanceof GameError) redirect(`/kariyer/turnuvalar?err=${e.code}`);
    throw e;
  }
  revalidatePath("/kariyer/turnuvalar");
}

/** M10.2: Turnuva kaydını iptal eder. */
export async function unregisterTournamentAction(formData: FormData): Promise<void> {
  const worldDay = Number(formData.get("worldDay"));
  const level = String(formData.get("level") ?? "") as TournamentLevel;
  try {
    await unregisterTournament(worldDay, level);
  } catch (e) {
    if (e instanceof GameError) redirect(`/kariyer/turnuvalar?err=${e.code}`);
    throw e;
  }
  revalidatePath("/kariyer/turnuvalar");
}

/** Bugün ekranındaki "Sen yokken" panelini kapatır (antrenman raporu + yokken oynanan turnuvalar birlikte). */
export async function clearAllReportsAction(): Promise<void> {
  await clearReport();
  await clearAwayReport();
  await clearTraitReport();
  revalidatePath("/kariyer", "layout");
}

/** Geri bildirim / hata bildirimi gönderir (test haftası). */
export async function submitFeedbackAction(formData: FormData): Promise<void> {
  await submitFeedback({
    message: String(formData.get("message") ?? ""),
    page: String(formData.get("page") ?? ""),
    kind: String(formData.get("kind") ?? "feedback"),
  });
}

/** Premium kulüp İLGİ (lead) formu — gerçek kulüpler bilgi bırakır. Feedback tablosuna kind="club-lead"
 * olarak kaydolur (migration yok); admin geri bildirim panelinden görülür. */
export async function submitClubLeadAction(formData: FormData): Promise<void> {
  const clubName = String(formData.get("clubName") ?? "").trim().slice(0, 120);
  const contact = String(formData.get("contact") ?? "").trim().slice(0, 120);
  const phone = String(formData.get("phone") ?? "").trim().slice(0, 60);
  const email = String(formData.get("email") ?? "").trim().slice(0, 160);
  if (!clubName && !contact && !phone && !email) return;
  await submitFeedback({
    kind: "club-lead",
    message: `Kulüp: ${clubName} · İletişim: ${contact} · Tel: ${phone} · E-posta: ${email}`,
    page: "/kariyer/kulup",
  });
}

/** Market B2B lead — eskrim ürün markaları "ürünlerim burada olsun" (otomatik e-posta teklifi için). */
export async function submitBrandLeadAction(formData: FormData): Promise<void> {
  const brandName = String(formData.get("brandName") ?? "").trim().slice(0, 120);
  const contact = String(formData.get("contact") ?? "").trim().slice(0, 120);
  const phone = String(formData.get("phone") ?? "").trim().slice(0, 60);
  const email = String(formData.get("email") ?? "").trim().slice(0, 160);
  if (!brandName && !contact && !phone && !email) return;
  await submitFeedback({
    kind: "brand-lead",
    message: `Marka: ${brandName} · İletişim: ${contact} · Tel: ${phone} · E-posta: ${email}`,
    page: "/kariyer/ekipman",
  });
}

/** Arayüz dilini değiştirir (cookie'ye yazar). */
export async function setLocaleAction(formData: FormData): Promise<void> {
  const raw = String(formData.get("locale") ?? "tr") as Locale;
  const locale: Locale = LOCALES.includes(raw) ? raw : "tr";
  const c = await cookies();
  c.set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  revalidatePath("/", "layout");
}
