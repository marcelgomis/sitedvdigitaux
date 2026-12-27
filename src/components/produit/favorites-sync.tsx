"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { syncFavorites } from "@/lib/favoris/sync";

/** Relie les favoris de l'appareil au compte, après chaque changement de page. */
export function FavoritesSync() {
  const pathname = usePathname();
  useEffect(() => syncFavorites(), [pathname]);
  return null;
}
