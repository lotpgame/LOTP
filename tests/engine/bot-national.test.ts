import { describe, expect, it } from "vitest";
import { botCategory, nationalDays, nationalPointGroups } from "@/engine/tournament/botNational";
import { FIRST_SUNDAY_CHAMPIONSHIP } from "@/engine/season";

describe("bot şampiyonaları (25.12)", () => {
  it("yalnız ulusal şampiyona günleri: 17 ve 24 Aralık, sonra 3 Ocak'tan itibaren her pazar", () => {
    expect(nationalDays(84, FIRST_SUNDAY_CHAMPIONSHIP + 7)).toEqual([87, 94, 104, 111]);
  });
  it("botlar dünyayla büyür: 2. quarter'da U10, 3. quarter'da U12", () => {
    expect([1, 2, 3].map(botCategory)).toEqual(["U10", "U10", "U12"]);
  });
  it("puanlar derece grubuna göre toplanır; puansız derece atlanır", () => {
    const groups = nationalPointGroups([
      { playerId: 1, position: 1 },
      { playerId: 2, position: 2 },
      { playerId: 3, position: 3 },
      { playerId: 4, position: 3 },
      { playerId: 5, position: 65 },
    ]);
    expect(groups).toEqual([
      { points: 12, playerIds: [1] },
      { points: 9, playerIds: [2] },
      { points: 7, playerIds: [3, 4] },
    ]);
  });
});
