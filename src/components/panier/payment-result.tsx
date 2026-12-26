import {
  CircleCheck,
  CircleX,
  Download,
  Loader,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { Product } from "@/lib/data/types";

export type PaymentState = "verification" | "confirme" | "echoue";

const states: Record<
  PaymentState,
  { icon: LucideIcon; title: string; text: string; className: string }
> = {
  verification: {
    icon: Loader,
    title: "Vérification du paiement",
    text: "Nous attendons la confirmation du prestataire. Vous pouvez fermer cette page : le lien vous sera envoyé par e-mail.",
    className: "bg-accent-soft text-accent",
  },
  confirme: {
    icon: CircleCheck,
    title: "Paiement confirmé",
    text: "Vos fichiers sont prêts. Le lien vous a aussi été envoyé par e-mail.",
    className: "bg-emerald-100 text-emerald-900",
  },
  echoue: {
    icon: CircleX,
    title: "Le paiement n’a pas abouti",
    text: "Votre commande n’a pas été validée. Votre panier est conservé, vous pouvez réessayer.",
    className: "bg-rose-100 text-rose-900",
  },
};

type PaymentResultProps = {
  state: PaymentState;
  products: Product[];
  headingLevel?: "h1" | "h3";
};

export function PaymentResult({
  state,
  products,
  headingLevel: Heading = "h1",
}: PaymentResultProps) {
  const { icon: Icon, title, text, className } = states[state];
  return (
    <div className="mx-auto max-w-lg space-y-6 py-6 text-center">
      <span
        className={cn(
          "mx-auto grid size-20 place-items-center rounded-full",
          className,
        )}
      >
        <Icon
          aria-hidden
          className={cn(
            "size-9",
            state === "verification" &&
              "motion-safe:animate-spin motion-safe:[animation-duration:3s]",
          )}
        />
      </span>
      <div className="space-y-2">
        <Heading className="text-2xl font-bold tracking-tight">{title}</Heading>
        <p className="text-ink-muted">{text}</p>
      </div>
      {state === "confirme" && <DownloadList products={products} />}
      {state === "echoue" && (
        <Link href="/commande" className={buttonClass()}>
          Réessayer le paiement
        </Link>
      )}
    </div>
  );
}

export function DownloadList({ products }: { products: Product[] }) {
  return (
    <ul className="space-y-3 text-left">
      {products.map((product) => (
        <li
          key={product.slug}
          className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-canvas p-4"
        >
          <div className="min-w-0 flex-1 basis-48">
            <p className="font-semibold">{product.title}</p>
            <p className="text-sm text-ink-muted">
              {product.file.type}, {product.file.size}
            </p>
          </div>
          {/* Le téléchargement sécurisé arrive en phase 5. */}
          <button type="button" disabled className={buttonClass()}>
            <Download aria-hidden className="size-5" />
            Télécharger
            <span className="sr-only"> {product.title}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
