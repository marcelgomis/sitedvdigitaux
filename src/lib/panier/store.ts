import { z } from "zod";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { MAX_ITEMS } from "./limits";

const STORAGE_KEY = "boutique-v1";

const slugList = z
  .array(z.string().regex(/^[a-z0-9-]{1,60}$/))
  .max(MAX_ITEMS)
  .catch([]);
const savedState = z
  .object({
    cart: slugList,
    favorites: slugList,
    favoritesOwner: z.string().nullable().catch(null),
  })
  .catch({ cart: [], favorites: [], favoritesOwner: null });

type ShopState = {
  /** Identifiants seulement : les prix sont toujours relus sur le serveur. */
  cart: string[];
  favorites: string[];
  /** Compte auquel ces favoris appartiennent, ou null sur un appareil seul. */
  favoritesOwner: string | null;
  setFavorites: (favorites: string[], owner: string | null) => void;
  addToCart: (slug: string) => void;
  removeFromCart: (slugs: string[]) => void;
  toggleFavorite: (slug: string) => void;
};

const add = (list: string[], slug: string) =>
  list.includes(slug) || list.length >= MAX_ITEMS ? list : [...list, slug];

export const useShop = create<ShopState>()(
  persist(
    (set) => ({
      cart: [],
      favorites: [],
      favoritesOwner: null,
      setFavorites: (favorites, favoritesOwner) =>
        set({ favorites: favorites.slice(0, MAX_ITEMS), favoritesOwner }),
      addToCart: (slug) => set(({ cart }) => ({ cart: add(cart, slug) })),
      removeFromCart: (slugs) =>
        set(({ cart }) => ({
          cart: cart.filter((slug) => !slugs.includes(slug)),
        })),
      toggleFavorite: (slug) =>
        set(({ favorites }) => ({
          favorites: favorites.includes(slug)
            ? favorites.filter((item) => item !== slug)
            : add(favorites, slug),
        })),
    }),
    {
      name: STORAGE_KEY,
      partialize: ({ cart, favorites, favoritesOwner }) => ({
        cart,
        favorites,
        favoritesOwner,
      }),
      // Le contenu du navigateur peut être ancien ou modifié : on le vérifie.
      merge: (saved, current) => ({ ...current, ...savedState.parse(saved) }),
    },
  ),
);

/** Suit les changements faits dans un autre onglet. */
export function syncTabs(): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) void useShop.persist.rehydrate();
  };
  window.addEventListener("storage", onStorage);
  return () => window.removeEventListener("storage", onStorage);
}
