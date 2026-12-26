import { Heart, ShoppingCart, UserRound } from "lucide-react";
import { Suspense } from "react";
import { IconLink } from "./icon-link";
import { Logo } from "./logo";
import { NavDrawer } from "./nav-drawer";
import { HeaderNav, HeaderNavView } from "./nav-links";
import { SearchForm } from "./search-form";

export function SiteHeader({ cartCount }: { cartCount: number }) {
  return (
    <header className="sticky top-0 z-30 bg-canvas">
      <div className="mx-auto max-w-6xl space-y-3 px-3 py-3 sm:px-6">
        <div className="flex items-center gap-2 lg:gap-4">
          <NavDrawer cartCount={cartCount} />
          <Logo />
          <Suspense fallback={<HeaderNavView />}>
            <HeaderNav />
          </Suspense>
          <SearchForm className="hidden flex-1 lg:block" />
          <div className="ml-auto flex gap-2">
            <IconLink href="/favoris" label="Favoris" icon={Heart} />
            <IconLink
              href="/panier"
              label="Panier"
              icon={ShoppingCart}
              count={cartCount}
              className="hidden group-has-[[data-barre-achat]]/site:grid lg:grid"
            />
            <IconLink
              href="/compte"
              label="Mon compte"
              icon={UserRound}
              className="hidden lg:grid"
            />
          </div>
        </div>
        <SearchForm className="lg:hidden" />
      </div>
    </header>
  );
}
