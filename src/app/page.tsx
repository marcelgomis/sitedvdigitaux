import { Download, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import { discountPercent } from "@/lib/prix";
import { site } from "@/lib/site";

const example = { price: 1000, compareAt: 5000 };

/** Page témoin de la phase 0 : elle sera remplacée en phase 1. */
export default function HomePage() {
  return (
    <main className="mx-auto max-w-2xl p-3 sm:p-6">
      <div className="space-y-5 rounded-panel bg-panel p-5 sm:p-8">
        <section className="space-y-3 rounded-card bg-canvas p-6">
          <Badge tone="accent">
            <Zap aria-hidden className="size-4" />
            Site en construction
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight">{site.name}</h1>
          <p className="text-ink-muted">{site.description}</p>
        </section>

        <section
          aria-labelledby="exemple"
          className="space-y-4 rounded-card bg-canvas p-6"
        >
          <div className="flex flex-wrap gap-2">
            <Badge tone="digital">
              <Zap aria-hidden className="size-4" />
              Digital
            </Badge>
            <Badge tone="promo">
              -{discountPercent(example.price, example.compareAt)}%
            </Badge>
          </div>
          <h2 id="exemple" className="text-lg font-semibold">
            Exemple de produit
          </h2>
          <Price amount={example.price} compareAt={example.compareAt} />
          <Button disabled className="w-full">
            <Download aria-hidden className="size-5" />
            Bientôt disponible
          </Button>
        </section>
      </div>
    </main>
  );
}
