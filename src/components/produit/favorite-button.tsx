"use client";

import { Heart } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/cn";

type FavoriteButtonProps = {
  title: string;
  defaultFavorite?: boolean;
  className?: string;
};

/** L'état n'est pas encore conservé : ce sera fait en phase 2. */
export function FavoriteButton({
  title,
  defaultFavorite = false,
  className,
}: FavoriteButtonProps) {
  const [favorite, setFavorite] = useState(defaultFavorite);
  return (
    <button
      type="button"
      aria-pressed={favorite}
      aria-label={`Favori : ${title}`}
      onClick={() => setFavorite((value) => !value)}
      className={cn("group/coeur grid size-11 place-items-center", className)}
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
