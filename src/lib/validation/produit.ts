import { z } from "zod";
import { coverThemes, productFormats } from "@/lib/data/types";

export const required = (max: number) =>
  z
    .string()
    .trim()
    .min(1, "Ce champ est obligatoire.")
    .max(max, `${max} caractères au maximum.`);

/** Une valeur par ligne, sans les lignes vides. */
const lines = z.string().transform((value) =>
  value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean),
);

const amount = z.coerce
  .number("Indiquez un nombre.")
  .int("Le FCFA n’a pas de centimes.")
  .min(1, "Indiquez un prix.")
  .max(10_000_000, "Ce prix est trop élevé.");

export const productSchema = z
  .object({
    title: required(120),
    summary: required(200),
    description: required(5000).transform((value) =>
      value
        .split(/\r?\n\s*\r?\n/)
        .map((paragraph) => paragraph.trim())
        .filter(Boolean),
    ),
    format: z.enum(productFormats),
    category: z.uuid("Choisissez un rayon."),
    price: amount,
    compareAt: z.union([z.literal("").transform(() => null), amount]),
    fileContent: required(60),
    highlights: lines,
    outline: lines,
    excerpt: z.string().trim().max(400, "400 caractères au maximum."),
    coverTheme: z.enum(coverThemes),
    coverTitle: required(40),
  })
  .refine(({ price, compareAt }) => compareAt === null || compareAt > price, {
    path: ["compareAt"],
    message: "L’ancien prix doit être plus élevé que le prix actuel.",
  });

export type ProductInput = z.infer<typeof productSchema>;

/** Adresse d'un produit, tirée de son titre. */
export function slugify(title: string): string {
  return title
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replaceAll("œ", "oe")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 60)
    .replace(/^-+|-+$/g, "");
}

export const uploadKinds = {
  couverture: {
    bucket: "couvertures",
    maxBytes: 5 * 1024 * 1024,
    types: {
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      png: "image/png",
      webp: "image/webp",
      avif: "image/avif",
    },
  },
  fichier: {
    bucket: "fichiers",
    maxBytes: 5 * 1024 * 1024 * 1024,
    types: {
      pdf: "application/pdf",
      zip: "application/zip",
      mp4: "video/mp4",
      docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  },
} as const;

export type UploadKind = keyof typeof uploadKinds;

/** Extensions acceptées, au format d'un champ de fichier. */
export const acceptedTypes = (kind: UploadKind) =>
  Object.keys(uploadKinds[kind].types)
    .map((extension) => `.${extension}`)
    .join(",");

/**
 * Le type vient de l'extension : selon l'ordinateur, le navigateur donne
 * plusieurs noms au même format, surtout pour les fichiers ZIP.
 */
export function readFileType(kind: UploadKind, name: string) {
  const extension = name.split(".").at(-1)?.toLowerCase() ?? "";
  const types: Record<string, string> = uploadKinds[kind].types;
  const mimeType = Object.hasOwn(types, extension) ? types[extension] : null;
  return mimeType ? { extension, mimeType } : undefined;
}

export const reviewSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]{1,60}$/),
  rating: z.coerce.number().int().min(1).max(5),
  text: z
    .string()
    .trim()
    .min(10, "Écrivez au moins 10 caractères.")
    .max(1000, "1 000 caractères au maximum."),
});
