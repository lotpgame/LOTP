import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const ORIGIN = "https://www.lotpgame.com";

/** public/sw.js'i sahte bir tarayıcıda çalıştırır. */
function worker(openWindows: { focus: () => void; navigate: (u: string) => Promise<void> }[] = []) {
  const on: Record<string, (e: unknown) => void> = {};
  const showNotification = vi.fn(async (_title: string, _options: Record<string, unknown>) => {});
  const openWindow = vi.fn(async (_url: string) => {});
  const self = {
    addEventListener: (type: string, f: (e: unknown) => void) => (on[type] = f),
    location: { origin: ORIGIN },
    registration: { showNotification },
    clients: { matchAll: async () => openWindows, openWindow },
  };
  runInNewContext(readFileSync("public/sw.js", "utf8"), { self, URL });
  const fire = async (type: string, event: object) => {
    let work: unknown;
    on[type]({ ...event, waitUntil: (p: unknown) => (work = p) });
    await work;
  };
  return { fire, showNotification, openWindow };
}
const click = (url?: string) => ({ notification: { close: () => {}, data: { url } } });

describe("telefonda bildirim (service worker)", () => {
  it("gelen haberi başlık, metin ve adresiyle gösterir", async () => {
    const w = worker();
    await w.fire("push", { data: { json: () => ({ title: "Ali sana maç teklif etti", body: "Kabul et!", url: "/kariyer", tag: "offer:1" }) } });
    expect(w.showNotification).toHaveBeenCalledWith("Ali sana maç teklif etti", expect.objectContaining({ body: "Kabul et!", tag: "offer:1", data: { url: "/kariyer" } }));
  });

  it("içerik bozuksa da bildirim gösterir (iPhone şartı)", async () => {
    const w = worker();
    await w.fire("push", { data: { json: () => JSON.parse("{") } });
    expect(w.showNotification).toHaveBeenCalledTimes(1);
  });

  it("dokununca oyunun o sayfasını açar, yabancı adres açmaz", async () => {
    const w = worker();
    await w.fire("notificationclick", click("/kariyer/turnuvalar"));
    await w.fire("notificationclick", click("https://kotu.example/x"));
    expect(w.openWindow.mock.calls).toEqual([[`${ORIGIN}/kariyer/turnuvalar`], [ORIGIN]]);
  });

  it("oyun zaten açıksa yeni pencere açmaz, o pencereyi götürür", async () => {
    const open = { focus: vi.fn(), navigate: vi.fn(async (_url: string) => {}) };
    const w = worker([open]);
    await w.fire("notificationclick", click("/kariyer"));
    expect(open.navigate).toHaveBeenCalledWith(`${ORIGIN}/kariyer`);
    expect(w.openWindow).not.toHaveBeenCalled();
  });
});
