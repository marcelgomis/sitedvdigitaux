import { Play } from "lucide-react";
import Image from "next/image";
import type { CoverTheme, Product } from "@/lib/data/types";
import { cn } from "@/lib/cn";
import { formats } from "./formats";

export const coverColors: Record<
  CoverTheme,
  { ground: string; face: string; ink: string }
> = {
  foret: { ground: "#0f2f26", face: "#f2c14e", ink: "#0f2f26" },
  nuit: { ground: "#1c1b3a", face: "#f6efe0", ink: "#1c1b3a" },
  brique: { ground: "#f1d3bf", face: "#9a3412", ink: "#fff7ed" },
  ocean: { ground: "#cfe2e7", face: "#0e4a5c", ink: "#f3fbfd" },
  prune: { ground: "#e6d3ea", face: "#4a1747", ink: "#fdf4ff" },
  citron: { ground: "#223022", face: "#d9e86a", ink: "#1d2a1d" },
};

/**
 * Image envoyée par l'administration ou, à défaut, couverture dessinée en CSS.
 * Décorative : le titre du produit est toujours écrit à côté.
 */
export function ProductCover({
  product,
  className,
  sizes = "(min-width: 1024px) 25vw, 50vw",
  priority = false,
}: {
  product: Product;
  className?: string;
  /** Largeur affichée, pour ne pas charger une image trop grande. */
  sizes?: string;
  priority?: boolean;
}) {
  if (product.cover.image) {
    return (
      <div
        aria-hidden
        className={cn(
          "relative aspect-square overflow-hidden rounded-media bg-canvas",
          className,
        )}
      >
        <Image
          src={product.cover.image}
          alt=""
          fill
          sizes={sizes}
          preload={priority}
          className="object-cover"
        />
      </div>
    );
  }

  const { ground, face, ink } = coverColors[product.cover.theme];
  const Icon = formats[product.format].icon;
  const shape = { background: face, color: ink };
  const title = (
    <span className="text-[8.5cqw] leading-[1.02] font-extrabold tracking-tight text-balance">
      {product.cover.title}
    </span>
  );

  return (
    <div
      aria-hidden
      className={cn("aspect-square overflow-hidden rounded-media", className)}
      style={{ background: ground }}
    >
      <div className="@container relative mx-auto aspect-square h-full">
        {product.format === "ebook" && (
          <div className="absolute inset-x-[20%] top-[19%] bottom-[7%] perspective-distant">
            <div
              className="flex h-full rotate-y-[-16deg] flex-col justify-between rounded-l-[1cqw] rounded-r-[3cqw] border-l-[3cqw] border-black/20 p-[6cqw] shadow-[4cqw_4cqw_8cqw_rgb(0_0_0/0.3)]"
              style={shape}
            >
              {title}
              <Icon className="size-[18cqw] self-end" strokeWidth={1.5} />
            </div>
          </div>
        )}
        {product.format === "formation" && (
          <div className="absolute inset-x-[8%] top-[27%]">
            <div
              className="flex aspect-[16/11] flex-col justify-between rounded-[4cqw] border-[2.5cqw] border-black/50 p-[5cqw]"
              style={shape}
            >
              {title}
              <span
                className="grid size-[15cqw] place-items-center self-end rounded-full"
                style={{ background: ink, color: face }}
              >
                <Play className="size-[7cqw]" fill="currentColor" />
              </span>
            </div>
            <div className="mx-auto h-[4cqw] w-[24cqw] bg-black/50" />
            <div className="mx-auto h-[2cqw] w-[40cqw] rounded-full bg-black/50" />
          </div>
        )}
        {product.format === "modele" && (
          <div className="absolute inset-x-[20%] top-[21%] bottom-[8%]">
            <div className="absolute inset-0 rotate-[9deg] rounded-[2.5cqw] bg-white/40" />
            <div className="absolute inset-0 rotate-[3deg] rounded-[2.5cqw] bg-white/70" />
            <div
              className="absolute inset-0 flex -rotate-3 flex-col justify-between rounded-[2.5cqw] p-[6cqw] shadow-[0_3cqw_7cqw_rgb(0_0_0/0.25)]"
              style={shape}
            >
              {title}
              <span className="grid grid-cols-3 gap-[2cqw]">
                {Array.from({ length: 6 }, (_, index) => (
                  <span
                    key={index}
                    className="h-[5cqw] rounded-[1cqw] opacity-30"
                    style={{ background: ink }}
                  />
                ))}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
