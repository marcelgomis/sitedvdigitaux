import {
  ArrowRight,
  FileCheck,
  type LucideIcon,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { JsonLd } from "@/components/mise-en-page/json-ld";
import { ProductCover } from "@/components/produit/product-cover";
import { ProductGrid } from "@/components/produit/product-grid";
import { buttonClass } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { QuestionList } from "@/components/ui/question-list";
import { mainQuestions } from "@/lib/aide";
import { catalogue } from "@/lib/data";
import { defaultQuery } from "@/lib/data/query";
import type { Category, Product } from "@/lib/data/types";
import { organizationData } from "@/lib/referencement";

export const metadata: Metadata = {
  title: "E-books, formations et modèles à télécharger",
};

const SHELF_SIZE = 4;

export default async function HomePage() {
  const [categories, { products }, { products: onSale }] = await Promise.all([
    catalogue.listCategories(),
    catalogue.listProducts(defaultQuery),
    catalogue.listProducts({ ...defaultQuery, onSale: true }),
  ]);
  const latest = products.slice(0, SHELF_SIZE);
  // Un produit déjà montré dans les nouveautés n'est pas répété.
  const deals = onSale
    .filter(({ slug }) => !latest.some((product) => product.slug === slug))
    .slice(0, SHELF_SIZE);

  return (
    <div className="space-y-4">
      <JsonLd data={organizationData()} />
      <Hero products={products.slice(0, 3)} />
      <Panel className="space-y-12 lg:space-y-16">
        {categories.length > 0 && <Categories categories={categories} />}
        {latest.length > 0 && (
          <Shelf
            id="nouveautes"
            title="Nouveautés"
            href="/produits"
            products={latest}
          />
        )}
        <Steps />
        {deals.length > 0 && (
          <Shelf
            id="promotions"
            title="En promotion"
            href="/produits?promo=1"
            products={deals}
          />
        )}
        <Guarantees />
        <Section id="questions" title="Questions fréquentes" href="/aide">
          <QuestionList questions={mainQuestions} />
        </Section>
      </Panel>
    </div>
  );
}

function Hero({ products }: { products: Product[] }) {
  return (
    <section className="grid items-center gap-10 overflow-hidden rounded-panel bg-ink px-5 pt-10 pb-8 text-white sm:px-10 md:grid-cols-2 md:py-14 lg:px-14 lg:py-20">
      <div className="space-y-6">
        <h1 className="text-4xl font-bold tracking-tight text-balance lg:text-5xl">
          Des guides, formations et modèles prêts à télécharger
        </h1>
        <p className="max-w-md text-lg text-zinc-300">
          Payez avec Wave, Orange Money ou votre carte. Votre fichier est
          disponible dès que le paiement est confirmé, sans créer de compte.
        </p>
        <Link href="/produits" className={buttonClass("primary", "px-8")}>
          Voir les produits
          <ArrowRight aria-hidden className="size-5" />
        </Link>
      </div>
      {products.length === 3 && (
        // Trois couvertures en éventail : la plus récente au centre, devant.
        <div className="mx-auto flex w-full max-w-md items-center justify-center pb-4">
          <ProductCover
            product={products[1]}
            sizes="180px"
            className="w-2/5 translate-x-1/4 -rotate-6"
          />
          <ProductCover
            product={products[0]}
            sizes="220px"
            className="z-10 w-1/2 shrink-0 shadow-2xl"
          />
          <ProductCover
            product={products[2]}
            sizes="180px"
            className="w-2/5 -translate-x-1/4 rotate-6"
          />
        </div>
      )}
    </section>
  );
}

function Section({
  id,
  title,
  href,
  children,
}: {
  id: string;
  title: string;
  href?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <h2 id={id} className="text-2xl font-bold tracking-tight sm:text-3xl">
          {title}
        </h2>
        {href && (
          <Link
            href={href}
            aria-label={`Tout voir : ${title}`}
            className="flex min-h-11 shrink-0 items-center font-semibold text-brand underline-offset-4 hover:underline"
          >
            Tout voir
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

function Shelf({
  products,
  ...section
}: {
  id: string;
  title: string;
  href: string;
  products: Product[];
}) {
  return (
    <Section {...section}>
      <ProductGrid products={products} headingLevel="h3" />
    </Section>
  );
}

function Categories({ categories }: { categories: Category[] }) {
  return (
    <Section id="rayons" title="Rayons">
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map(({ slug, name, description }) => (
          <li key={slug}>
            <Link
              href={`/categories/${slug}`}
              className="flex h-full items-center justify-between gap-4 rounded-card bg-canvas p-5 transition-colors hover:bg-line"
            >
              <span>
                <span className="block text-lg font-semibold">{name}</span>
                <span className="text-sm text-ink-muted">{description}</span>
              </span>
              <ArrowRight aria-hidden className="size-5 shrink-0 text-brand" />
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

const steps = [
  {
    title: "Choisissez",
    text: "Le contenu, le format et la taille du fichier sont indiqués sur chaque fiche.",
  },
  {
    title: "Payez",
    text: "Indiquez votre e-mail et votre téléphone, puis validez sur la page de paiement.",
  },
  {
    title: "Téléchargez",
    text: "Le fichier s’ouvre depuis votre commande. Un lien vous est aussi envoyé par e-mail.",
  },
];

function Steps() {
  return (
    <Section id="etapes" title="Comment ça marche">
      <ol className="grid gap-6 md:grid-cols-3 md:gap-8">
        {steps.map(({ title, text }, index) => (
          <li key={title} className="flex gap-4 md:block md:space-y-3">
            <span
              aria-hidden
              className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-lg font-bold text-brand"
            >
              {index + 1}
            </span>
            <div className="space-y-1">
              <h3 className="text-lg font-semibold">{title}</h3>
              <p className="text-ink-muted">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}

const guarantees: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: ShieldCheck,
    title: "Code secret jamais demandé",
    text: "Vous payez sur la page du prestataire. Nous ne voyons ni votre code, ni le numéro de votre carte.",
  },
  {
    icon: RotateCcw,
    title: "Lien perdu, lien renvoyé",
    text: "Avec l’e-mail de votre achat, la page de suivi vous renvoie l’accès à vos fichiers.",
  },
  {
    icon: FileCheck,
    title: "Fichier conforme ou remboursé",
    text: "Un fichier illisible ou différent de sa description est corrigé ou remboursé.",
  },
];

function Guarantees() {
  return (
    <Section id="garanties" title="Acheter sans crainte">
      <ul className="grid gap-3 md:grid-cols-3">
        {guarantees.map(({ icon: Icon, title, text }) => (
          <li key={title} className="space-y-3 rounded-card bg-canvas p-5">
            <Icon aria-hidden className="size-6 text-brand" />
            <h3 className="font-semibold">{title}</h3>
            <p className="text-sm text-ink-muted">{text}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
