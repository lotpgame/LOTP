import { describe, expect, it } from "vitest";
import { daysWithoutTraining, type DiaryEntry } from "@/engine/diary";

describe("Kariyer Günlüğü — boş gün kalmaz", () => {
  const train = (day: number, session?: string): DiaryEntry => ({ day, kind: "train", session });

  it("24 Aralık'tan sonra yazılmamış günleri bulur, bugünü saymaz", () => {
    expect(daysWithoutTraining([train(93, "PHYSICAL"), train(94, "MENTAL"), { day: 97, kind: "event", key: "badDay" }], [], 98)).toEqual([95, 96, 97]);
  });
  it("turnuva, dinlenme ve sakatlık günü boş sayılmaz", () => {
    expect(daysWithoutTraining([train(90, "MENTAL"), train(91, "REST"), train(92, "INJURED")], [93], 94)).toEqual([]);
  });
  it("gün-gün kayıttan önceki eski dönem doldurulmaz", () => {
    expect(daysWithoutTraining([train(10)], [], 60)).toEqual([]);
    expect(daysWithoutTraining([train(10), train(58, "MENTAL")], [], 60)).toEqual([59]);
  });
});
