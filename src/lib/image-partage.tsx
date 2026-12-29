import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";
import { bars, slash } from "@/components/mise-en-page/logo";
import { site } from "@/lib/site";

export const shareImageSize = { width: 1200, height: 630 };

const fonts = "node_modules/@fontsource/inter/files";

type ShareImageProps = {
  title: string;
  caption: string;
  /** Couverture dessinée à droite du texte. */
  cover?: { title: string; ground: string; face: string; ink: string };
};

/** Image affichée quand un lien est partagé sur WhatsApp ou Facebook. */
export async function shareImage(props: ShareImageProps) {
  return new Response(await drawImage(props), {
    headers: { "Content-Type": "image/png" },
  });
}

/** Le dessin est lent : il n'est refait que si le texte ou le prix change. */
async function drawImage({ title, caption, cover }: ShareImageProps) {
  "use cache";
  cacheLife("max");
  const [medium, extraBold] = await Promise.all([
    readFile(join(process.cwd(), fonts, "inter-latin-500-normal.woff")),
    readFile(join(process.cwd(), fonts, "inter-latin-800-normal.woff")),
  ]);
  const image = new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        gap: 64,
        padding: 72,
        background: "#18181b",
        color: "#ffffff",
        fontFamily: "Inter",
      }}
    >
      <div
        style={{
          flex: 1,
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <svg width="48" height="48" viewBox="14 14 36 36">
            <path d={bars} fill="#ffffff" />
            <path d={slash} fill="#f0591a" />
          </svg>
          <span style={{ fontSize: 40, fontWeight: 800 }}>{site.name}</span>
        </div>
        <span
          style={{
            fontSize: title.length > 60 ? 54 : 68,
            fontWeight: 800,
            lineHeight: 1.1,
            letterSpacing: -2,
          }}
        >
          {title}
        </span>
        <span style={{ fontSize: 34, color: "#d4d4d8" }}>
          {/* La police n'a pas l'espace fine des prix. */}
          {caption.replace(/[\u00a0\u202f]/g, " ")}
        </span>
      </div>
      {cover && (
        <div
          style={{
            width: 380,
            height: 480,
            display: "flex",
            padding: 40,
            borderRadius: 32,
            background: cover.ground,
          }}
        >
          <div
            style={{
              flex: 1,
              display: "flex",
              padding: 32,
              borderRadius: 16,
              background: cover.face,
              color: cover.ink,
              fontSize: 42,
              fontWeight: 800,
              lineHeight: 1.05,
            }}
          >
            {cover.title}
          </div>
        </div>
      )}
    </div>,
    {
      ...shareImageSize,
      fonts: [
        { name: "Inter", data: medium, weight: 500 },
        { name: "Inter", data: extraBold, weight: 800 },
      ],
    },
  );
  return image.arrayBuffer();
}
