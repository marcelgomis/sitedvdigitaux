import { Download } from "lucide-react";
import { buttonClass } from "@/components/ui/button";

type DownloadItem = {
  id: string;
  title: string;
  file: { type: string; size: string };
};

type DownloadListProps = {
  items: DownloadItem[];
};

export function DownloadList({ items }: DownloadListProps) {
  return (
    <ul className="space-y-3 text-left">
      {items.map(({ id, title, file }) => (
        <li
          key={id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-canvas p-4"
        >
          <div className="min-w-0 flex-1 basis-48">
            <p className="font-semibold">{title}</p>
            <p className="text-sm text-ink-muted">
              {file.type}, {file.size}
            </p>
          </div>
          {/* Un simple lien : c'est un fichier, pas une page du site. */}
          <a
            href={`/api/telechargement/${id}`}
            download
            className={buttonClass()}
          >
            <Download aria-hidden className="size-5" />
            Télécharger
            <span className="sr-only"> {title}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
