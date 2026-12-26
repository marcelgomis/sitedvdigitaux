import BoutiqueLayout from "./(boutique)/layout";
import NotFound from "./(boutique)/not-found";

/** Adresses inconnues : même habillage que le reste du site. */
export default function RootNotFound() {
  return (
    <BoutiqueLayout params={Promise.resolve({})}>
      <NotFound />
    </BoutiqueLayout>
  );
}
