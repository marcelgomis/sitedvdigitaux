"use client";

import { type ReactNode, useRef, useState } from "react";
import { cn } from "@/lib/cn";

type Slide = { label: string; content: ReactNode };

export function ProductGallery({ slides }: { slides: Slide[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);

  function show(index: number) {
    const element = track.current;
    element?.scrollTo({ left: index * element.clientWidth });
  }

  return (
    <div className="space-y-3">
      <div
        ref={track}
        role="region"
        aria-label="Aperçu du produit"
        tabIndex={0}
        onScroll={(event) => {
          const { scrollLeft, clientWidth } = event.currentTarget;
          setCurrent(Math.round(scrollLeft / clientWidth));
        }}
        className="flex snap-x snap-mandatory scrollbar-none overflow-x-auto rounded-card motion-safe:scroll-smooth"
      >
        {slides.map(({ label, content }) => (
          <div
            key={label}
            className="aspect-square w-full shrink-0 snap-center lg:aspect-4/3"
          >
            {content}
          </div>
        ))}
      </div>
      <div className="flex justify-center gap-2">
        {slides.map(({ label }, index) => (
          <button
            key={label}
            type="button"
            aria-label={`Voir : ${label}`}
            aria-current={index === current}
            onClick={() => show(index)}
            className={cn(
              "min-h-11 rounded-full px-4 text-sm font-semibold",
              index === current ? "bg-ink text-white" : "bg-canvas",
            )}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
