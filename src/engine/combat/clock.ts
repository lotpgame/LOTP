/**
 * Maç saati: her anlatım satırı, o andaki periyodun KALAN süresini (sn) satırın sonunda taşır ("… 3–2<TAB>74").
 * Ayrı sütun açılmaz; eski maçların satırlarında süre yoktur → sayaç gösterilmez. Ekrana `readLog`dan geçmeden satır verilmez.
 */
const MARK = "\t";

export const stamp = (line: string, secondsLeft: number): string => `${line}${MARK}${Math.max(0, Math.round(secondsLeft))}`;

/** Satırları süresinden ayırır. Süresi yazılmamış satır (kapanış) bir öncekinin süresini gösterir. */
export function readLog(raw: readonly string[]): { log: string[]; clock: (number | null)[] } {
  let last: number | null = null;
  const clock: (number | null)[] = [];
  const log = raw.map((line) => {
    const at = line.lastIndexOf(MARK);
    if (at >= 0) last = Number(line.slice(at + 1));
    clock.push(last);
    return at >= 0 ? line.slice(0, at) : line;
  });
  return { log, clock };
}
