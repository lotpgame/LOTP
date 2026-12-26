"use client";

import Link from "next/link";
import { useEffect, type ReactNode } from "react";
import { subscribeInstall } from "./installOffer";

/** Yasal/rehber sayfalarının altındaki "ana sayfa" bağlantısı. */
export function HomeLink({ children }: { children: ReactNode }) {
  // Yükleme olayı bu sayfadayken gelirse sakla; ana sayfadaki InstallPrompt kullanır.
  useEffect(() => subscribeInstall(() => {}), []);
  return (
    <Link href="/" className="underline">
      {children}
    </Link>
  );
}
