import { describe, expect, it } from "vitest";
import { DEFAULT_WEEKLY_PLAN, weeklyPlan } from "@/engine/training";

describe("Haftalık plan", () => {
  it("plana dokunmamış sporcu hafta içi 5 gün çalışır, hafta sonu dinlenir", () => {
    for (const saved of ["TECHNICAL,PHYSICAL,REST", "", null]) expect(weeklyPlan(saved)).toEqual(DEFAULT_WEEKLY_PLAN);
    expect(DEFAULT_WEEKLY_PLAN.slice(0, 5)).not.toContain("REST");
    expect(DEFAULT_WEEKLY_PLAN.slice(5)).toEqual(["REST", "REST"]);
  });
  it("kendi planını kaydedenin planı aynen kalır, tümü dinlenme olsa bile", () => {
    expect(weeklyPlan("PHYSICAL,REST,TACTICAL,REST,REST,TECHNICAL,REST")).toEqual(["PHYSICAL", "REST", "TACTICAL", "REST", "REST", "TECHNICAL", "REST"]);
    expect(weeklyPlan("REST,REST,REST,REST,REST,REST,REST")).toEqual(Array(7).fill("REST"));
  });
});
