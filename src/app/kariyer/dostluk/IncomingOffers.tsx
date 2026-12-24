import { acceptFriendlyAction, declineFriendlyAction } from "@/app/actions";
import { t, type Locale } from "@/i18n";
import type { FriendlyOfferDTO } from "@/server/friendlyService";
import { FriendlyButton } from "./FriendlyButton";

/** Gelen maç teklifleri: Kabul et (maç hemen oynanır) / Reddet. Kulüp ve Bugün sayfaları ortak kullanır. */
export function IncomingOffers({ offers, locale }: { offers: FriendlyOfferDTO[]; locale: Locale }) {
  return (
    <ul className="flex flex-col gap-2">
      {offers.map((o) => (
        <li key={o.id} className="panel flex flex-wrap items-center gap-2 border-ink p-3">
          <span className="min-w-0 flex-1 text-[14px] font-medium">{t(locale, "friendly.incoming", { name: o.name })}</span>
          <FriendlyButton action={declineFriendlyAction} name="id" value={o.id} label={t(locale, "friendly.decline")} />
          <FriendlyButton action={acceptFriendlyAction} name="id" value={o.id} label={t(locale, "friendly.accept")} primary />
        </li>
      ))}
    </ul>
  );
}
