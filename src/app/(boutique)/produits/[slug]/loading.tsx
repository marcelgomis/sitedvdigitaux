import { Panel } from "@/components/ui/panel";

export default function Loading() {
  return (
    <Panel role="status">
      <span className="sr-only">Chargement du produit</span>
      <div
        aria-hidden
        className="grid animate-pulse gap-6 pt-14 lg:grid-cols-[1fr_24rem] lg:gap-8"
      >
        <div className="aspect-square rounded-card bg-canvas lg:aspect-4/3" />
        <div className="h-96 rounded-card bg-canvas" />
      </div>
    </Panel>
  );
}
