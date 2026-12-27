"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const READING = /^\/(eskrim|haberler|nasil-oynanir|hakkinda|sss|fiyatlandirma|kosullar|gizlilik|iade)(\/|$)/;

/** Okuma sayfası mı? Bunlar dik telefonda da okunur; "yan çevir" ekranı yalnız oyuna aittir. */
export const isReadingPage = (path: string | null) => !!path && READING.test(path);

/** İçindekini yalnız oyun sayfalarında gösterir (Google da siteyi dik telefon gibi gezer; kapı yazıyı örtüyordu). */
export function GamePagesOnly({ children }: { children: ReactNode }) {
  return isReadingPage(usePathname()) ? null : children;
}
