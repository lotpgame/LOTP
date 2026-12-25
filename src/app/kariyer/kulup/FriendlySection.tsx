import Link from "next/link";
import { cancelFriendlyAction, offerFriendlyAction } from "@/app/actions";
import { t, type Locale } from "@/i18n";
import { Icon } from "@/app/ui/Icon";
import type { FriendlyBoardDTO } from "@/server/friendlyService";
import { Avatar } from "../Avatar";
import { avatarSrc } from "../avatarImage";
import { DenarMark } from "../DenarMark";
import { FriendlyButton } from "../dostluk/FriendlyButton";
import { IncomingOffers } from "../dostluk/IncomingOffers";

/** Kulüp sayfasında dostluk maçı durumu: kalan hak, gelen/giden teklifler, antrenman partnerleri, son maçlar. */
export function FriendlySection({ board, locale }: { board: FriendlyBoardDTO; locale: Locale }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="panel p-3">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[14px]">
          <span className="font-semibold">
            {t(locale, "friendly.left")}: <span className="num">{board.left}/{board.limit}</span>
          </span>
          <span className="flex items-center gap-1 text-[13px] text-steel">
            {t(locale, "friendly.fee")} <DenarMark size={12} /> <span className="num">{board.fee}</span> · {t(locale, "friendly.gain", { n: board.xp })}
          </span>
        </div>
        <p className="mt-1.5 text-[13px] text-steel">{t(locale, "friendly.intro")}</p>
      </div>

      {board.incoming.length > 0 && <IncomingOffers offers={board.incoming} locale={locale} />}

      {board.outgoing.length > 0 && (
        <ul className="flex flex-col gap-2">
          {board.outgoing.map((o) => (
            <li key={o.id} className="panel flex items-center gap-2 p-3">
              <span className="min-w-0 flex-1 text-[14px] text-steel">{t(locale, "friendly.waiting", { name: o.name })}</span>
              <FriendlyButton action={cancelFriendlyAction} name="id" value={o.id} label={t(locale, "friendly.cancel")} />
            </li>
          ))}
        </ul>
      )}

      {board.partners.length > 0 && (
        <div>
          <h3 className="kicker">{t(locale, "friendly.partners")}</h3>
          <p className="mb-2 text-[13px] text-steel">{t(locale, "friendly.partnersNote")}</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {board.partners.map((p) => (
              <li key={p.code} className="panel flex items-center gap-3 p-3 text-[14px]">
                <Avatar name={p.name} src={avatarSrc(p.avatar, p.age)} size={48} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{p.name}</span>
                  <span className="num text-[13px] text-steel">
                    {p.age} {t(locale, "common.age")}
                  </span>
                </span>
                <FriendlyButton action={offerFriendlyAction} name="code" value={p.code} label={t(locale, "friendly.offer")} primary disabled={!board.canOffer} />
              </li>
            ))}
          </ul>
        </div>
      )}

      {board.recent.length > 0 && (
        <div>
          <h3 className="kicker mb-2">{t(locale, "friendly.recent")}</h3>
          <ul className="panel divide-y divide-line overflow-hidden">
            {board.recent.map((r) => (
              <li key={r.id}>
                <Link href={r.isNew ? `/dostluk/${r.id}` : `/kariyer/dostluk/${r.id}`} prefetch={false} className="flex min-h-11 items-center gap-2 px-3 text-[14px] active:bg-arena-2">
                  <span className="min-w-0 flex-1 truncate">{r.opponent}</span>
                  {r.isNew ? (
                    <span className="font-semibold">{t(locale, "friendly.watch")}</span>
                  ) : (
                    <span className={`num ${r.won ? "font-semibold" : "text-steel"}`}>
                      {r.myScore}–{r.oppScore}
                    </span>
                  )}
                  <Icon name="chevron-right" size={16} className="shrink-0 text-steel" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
