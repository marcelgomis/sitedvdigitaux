"use client";

import { Heart } from "lucide-react";
import { cn } from "@/lib/cn";
import { saveFavorite } from "@/lib/favoris/sync";
import { useShop } from "@/lib/panier/store";

type FavoriteButtonProps = { slug: string; title: string; className?: string };

export function FavoriteButton({
  slug,
  title,
  className,
}: FavoriteButtonProps) {
  const favorite = useShop(({ favorites }) => favorites.includes(slug));
  const toggle = useShop(({ toggleFavorite }) => toggleFavorite);
  return (
    <button
      type="button"
      aria-pressed={favorite}
      aria-label={`Favori : ${title}`}
      onClick={() => {
        toggle(slug);
        saveFavorite(slug, !favorite);
      }}
      className={cn("grid size-11 place-items-center", className)}
    >
      <span className="grid size-9 place-items-center rounded-full bg-panel shadow-sm">
        <Heart
          aria-hidden
          className={cn("size-5", favorite && "fill-promo text-promo")}
        />
      </span>
    </button>
  );
}
