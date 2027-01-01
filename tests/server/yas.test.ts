import { beforeEach, describe, expect, it, vi } from "vitest";

const findMany = vi.hoisted(() => vi.fn());
vi.mock("@/db/client", () => ({ prisma: { gameState: { findMany } } }));
vi.mock("@/db", () => ({ prisma: { gameState: { findMany } } }));

import { ageQuarters, currentAge } from "@/server/careerService";

const BORN = new Date(Date.UTC(2018, 0, 1)); // herkes 8 yaşında başlar
const day = (y: number, m: number, d: number) => Math.round((Date.UTC(y, m - 1, d) - Date.UTC(2026, 8, 21)) / 86_400_000);

/** id 1: ilk sezonda başlayan, id 2: ikinci sezonda başlayan oyuncu, id 3: bot. */
async function ages(today: number) {
  const q = await ageQuarters([{ id: 1, isAI: false }, { id: 2, isAI: false }, { id: 3, isAI: true }], today);
  return [1, 2, 3].map((id) => currentAge(BORN, q.get(id)!));
}

describe("yaş her ekranda aynı kuralla", () => {
  beforeEach(() => {
    findMany.mockResolvedValue([
      { humanPlayerId: 1, careerStartDay: day(2026, 10, 5) },
      { humanPlayerId: 2, careerStartDay: day(2026, 12, 20) },
    ]);
  });

  it("ikinci sezon 14 Aralık 2026'da başlar: ilk sezonda başlayan 9 olur", async () => {
    expect((await ages(day(2026, 12, 13)))[0]).toBe(8);
    expect((await ages(day(2026, 12, 14)))[0]).toBe(9);
  });

  it("takvim yılbaşı yaşı değiştirmez; yeni başlayan sezon bitene kadar 8 kalır", async () => {
    expect(await ages(day(2026, 12, 31))).toEqual([9, 8, 9]);
    expect(await ages(day(2027, 1, 1))).toEqual([9, 8, 9]);
    expect(await ages(day(2027, 3, 7))).toEqual([9, 8, 9]);
  });

  it("üçüncü sezon 8 Mart 2027'de başlar: herkes bir yaş büyür", async () => {
    expect(await ages(day(2027, 3, 8))).toEqual([10, 9, 10]);
  });
});
