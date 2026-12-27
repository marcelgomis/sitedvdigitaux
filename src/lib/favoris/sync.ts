import { z } from "zod";
import { readMarker } from "@/lib/auth/marker";
import { useShop } from "@/lib/panier/store";

type Change = { add?: string[]; remove?: string[] };

const answer = z.array(z.string());
let queue = Promise.resolve();
let waiting = 0;
/** Compte dont la liste a déjà été relue depuis l'ouverture de l'onglet. */
let loadedFor: string | undefined;

/**
 * Envoie un changement et reprend la liste du compte. Les envois passent un par
 * un, et seule la dernière réponse compte : un clic rapide n'est jamais annulé
 * par une réponse plus ancienne.
 */
function send(owner: string, change: Change) {
  waiting += 1;
  queue = queue
    .then(async () => {
      const response = await fetch("/api/favoris", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(change),
      });
      if (!response.ok) throw new Error(`Statut ${response.status}`);
      const favorites = answer.parse(await response.json());
      loadedFor = owner;
      const isCurrent = readMarker(document.cookie) === owner;
      if (waiting === 1 && isCurrent) {
        useShop.getState().setFavorites(favorites, owner);
      }
    })
    // Sans réseau, l'appareil garde sa liste ; on relira celle du compte.
    .catch(() => {
      loadedFor = undefined;
    })
    .finally(() => {
      waiting -= 1;
    });
}

export function syncFavorites() {
  const { favorites, favoritesOwner, setFavorites } = useShop.getState();
  const owner = readMarker(document.cookie);

  // Déconnecté, ou autre compte : ces favoris ne sont plus à cette personne.
  const isForeign = favoritesOwner !== null && favoritesOwner !== owner;
  if (isForeign) setFavorites([], null);
  if (!owner) {
    loadedFor = undefined;
    return;
  }
  if (loadedFor === owner || waiting > 0) return;
  // Première fois : on ajoute au compte les favoris choisis sans être connecté.
  const isNew = favoritesOwner === null && favorites.length > 0;
  send(owner, isNew ? { add: favorites } : {});
}

/** À appeler après un clic sur le cœur. Sans compte, rien n'est envoyé. */
export function saveFavorite(slug: string, isFavorite: boolean) {
  const owner = readMarker(document.cookie);
  if (!owner) return;
  const { favorites, favoritesOwner } = useShop.getState();
  const add = favoritesOwner === owner ? [slug] : favorites;
  if (isFavorite) send(owner, { add });
  else send(owner, { remove: [slug] });
}
