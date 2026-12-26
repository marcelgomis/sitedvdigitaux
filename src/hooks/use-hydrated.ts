"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** Faux dans le HTML du serveur, qui ignore le panier de l'appareil. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
