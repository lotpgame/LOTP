import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AD_COOLDOWN_MS } from "@/engine/ads";
import { dueNotices, isPushEndpoint, MAX_PER_RUN, type NoticeFacts } from "@/engine/notices";
import { FIRST_SUNDAY_CHAMPIONSHIP } from "@/engine/season";
import { worldEventStartMs } from "@/engine/worldclock";
import { LOCALES, t } from "@/i18n";

const START = worldEventStartMs(FIRST_SUNDAY_CHAMPIONSHIP); // 3 Ocak 2027 Pazar 17:00 GMT
const MIN = 60_000;
const base: NoticeFacts = {
  nowMs: START - 5 * 60 * MIN,
  localHour: 15,
  offers: [],
  results: [],
  today: null,
  tomorrow: null,
  finishedDay: null,
  teamQuarter: null,
  lastAdMs: null,
  gift: null,
  healedDay: null,
  birthday: null,
};
const none = new Set<string>();
const keys = (f: Partial<NoticeFacts>, sent = none, muted = none) => dueNotices({ ...base, ...f }, sent, muted).map((n) => n.key);
const today = { day: 104, startMs: START, registered: true };

describe("telefon bildirimleri", () => {
  it("haber yoksa bildirim yok", () => expect(keys({})).toEqual([]));

  it("maç teklifi bir kez haber verilir", () => {
    const offers = [{ id: 7, name: "Ali" }];
    expect(keys({ offers })).toEqual(["offer:7"]);
    expect(keys({ offers }, new Set(["offer:7"]))).toEqual([]);
  });

  it("gece (yerel 21:00–08:00) hiçbir şey gitmez", () => {
    for (const localHour of [21, 23, 0, 3, 7]) expect(keys({ localHour, offers: [{ id: 1, name: "A" }], today, nowMs: START - 30 * MIN })).toEqual([]);
    expect(keys({ localHour: 8, offers: [{ id: 1, name: "A" }] })).toHaveLength(1);
    expect(keys({ localHour: 20, offers: [{ id: 1, name: "A" }] })).toHaveLength(1);
  });

  it("turnuva 3 Ocak 17:00 GMT: sabah yalnız kayıtlıya, son saatte herkese; başlayınca susar", () => {
    expect(new Date(START).toISOString()).toBe("2027-01-03T17:00:00.000Z");
    const free = { ...today, registered: false };
    expect(keys({ today })).toEqual(["today:104"]);
    expect(keys({ today: free })).toEqual([]);
    const soon = dueNotices({ ...base, today: free, nowMs: START - 40 * MIN }, none, none)[0];
    expect(soon).toMatchObject({ key: "soon:104", ttlSec: 40 * 60, vars: { n: 40 }, tourDay: 104 });
    expect(keys({ today, nowMs: START + MIN })).toEqual([]);
  });

  it("kayıt hatırlatması malzeme eksikse ekipman sayfasına götürür", () => {
    const at = (kitReady: boolean) => dueNotices({ ...base, tomorrow: { day: 104, kitReady } }, none, none)[0];
    expect(at(true)).toMatchObject({ text: "register", url: "/kariyer/turnuvalar" });
    expect(at(false)).toMatchObject({ text: "registerKit", url: "/kariyer/ekipman", key: at(true).key });
  });

  it("son kayıt günü: her dilde turnuvanın adı, kayıt metninde kapanış saati yazar", () => {
    for (const l of LOCALES) {
      expect(t(l, "push.registerKit.t")).toBe(t(l, "push.register.t"));
      expect(t(l, "push.register.b", { tour: "U10 X" })).toMatch(/U10 X.*00:00 GMT/);
      expect(t(l, "push.registerKit.b", { tour: "U10 X" })).toContain("U10 X");
    }
    expect(t("tr", "push.register.t")).toBe("Bugün son kayıt günü!");
  });

  it("reklam: bekleme bitince, izlenen her reklam için bir kez; günler sonra gitmez", () => {
    const at = (ago: number) => keys({ lastAdMs: base.nowMs - ago });
    expect(at(AD_COOLDOWN_MS - MIN)).toEqual([]);
    expect(at(AD_COOLDOWN_MS)).toHaveLength(1);
    expect(at(25 * 60 * MIN)).toEqual([]);
  });

  it("kapatılan konu gitmez, bir seferde en çok iki haber gider", () => {
    const f = { offers: [{ id: 1, name: "A" }], today, gift: "newYear", lastAdMs: base.nowMs - AD_COOLDOWN_MS };
    expect(keys(f)).toHaveLength(MAX_PER_RUN);
    expect(keys(f, none, new Set(["match", "tournament"]))).toEqual(["gift:newYear", expect.stringMatching(/^ad:/)]);
    expect(keys(f, none, new Set(["match", "tournament", "club", "ad"]))).toEqual([]);
  });

  it("her bildirimin 9 dilde metni var ve boşlukları doluyor", () => {
    const all: Partial<NoticeFacts>[] = [
      { offers: [{ id: 1, name: "A" }] }, { results: [{ id: 1, name: "A" }] }, { today }, { today, nowMs: START - MIN }, { tomorrow: { day: 104, kitReady: true } },
      { tomorrow: { day: 104, kitReady: false } }, { finishedDay: 104 }, { teamQuarter: 2 }, { lastAdMs: base.nowMs - AD_COOLDOWN_MS }, { gift: "newYear" }, { healedDay: 5 }, { birthday: { quarter: 2, age: 9 } },
    ];
    for (const f of all) {
      const n = dueNotices({ ...base, ...f }, none, none)[0];
      for (const locale of LOCALES)
        for (const part of ["t", "b"]) {
          const text = t(locale, `push.${n.text}.${part}`, { ...n.vars, tour: "X" });
          expect(text, `${locale} ${n.text}.${part}`).not.toMatch(/[{}]|^push\./);
        }
    }
  });

  it("adres yalnız bilinen bildirim servislerinden olabilir", () => {
    for (const ok of ["https://fcm.googleapis.com/fcm/send/abc", "https://web.push.apple.com/Qabc", "https://updates.push.services.mozilla.com/wpush/v2/x", "https://wns2-par02p.notify.windows.com/w/?token=x"])
      expect(isPushEndpoint(ok), ok).toBe(true);
    for (const bad of ["http://fcm.googleapis.com/x", "https://localhost/x", "https://169.254.169.254/latest", "https://fcm.googleapis.com.kotu.com/x", "https://kotunotify.windows.com/x", "https://fcm.googleapis.com:8443/x", "https://a@fcm.googleapis.com/x", "bozuk"])
      expect(isPushEndpoint(bad), bad).toBe(false);
  });

  it("cron: 16:00 GMT işi son saat haberini, 06–21 arası her saat kontrolü sağlar", () => {
    const { crons } = JSON.parse(readFileSync("vercel.json", "utf8")) as { crons: { path: string; schedule: string }[] };
    const hours = crons.filter((c) => c.path === "/api/bildirim").map((c) => Number(c.schedule.split(" ")[1]));
    expect(hours).toEqual(Array.from({ length: 16 }, (_, i) => i + 6));
  });
});
