"use server";

import { randomUUID } from "node:crypto";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import {
  notifyAbout,
  orderStore,
  emailDependencies,
  onSettled,
} from "@/lib/commandes";
import { accessUrl } from "@/lib/commandes/recu";
import {
  confirmPayment,
  createAccessTokens,
  verifyOrder,
} from "@/lib/commandes/service";
import { CATALOGUE_TAG } from "@/lib/data";
import { messages } from "@/lib/email/messages";
import {
  type FormState,
  invalid,
  text,
  typedValues,
  UNAVAILABLE,
} from "@/lib/formulaire";
import { getPaymentProvider } from "@/lib/paiement";
import { unwrap } from "@/lib/supabase/clients";
import { formatSize } from "@/lib/taille";
import {
  type ProductInput,
  productSchema,
  readFileType,
  slugify,
  uploadKinds,
} from "@/lib/validation/produit";
import { getOrderDetails } from "./commandes";
import { getAdminProduct } from "./produits";

/*
 * Chaque action vérifie elle-même les droits, et écrit avec la session de
 * l'administrateur : les règles d'accès de la base s'appliquent aussi.
 */

const id = z.uuid();
const UNIQUE_VIOLATION = "23505";

function failed(error: unknown, values?: FormState["values"]): FormState {
  console.error("Administration : opération impossible", error);
  return { error: UNAVAILABLE, values };
}

const toRow = (input: ProductInput) => ({
  title: input.title,
  summary: input.summary,
  description: input.description,
  format: input.format,
  category_id: input.category,
  price: input.price,
  compare_at: input.compareAt,
  file_content: input.fileContent,
  highlights: input.highlights,
  outline: input.outline,
  excerpt: input.excerpt,
  cover_theme: input.coverTheme,
  cover_title: input.coverTitle,
});

/** Crée un brouillon, ou enregistre un produit existant. */
export async function saveProduct(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const { client } = await requireAdmin("/admin/produits");
  const values = typedValues(formData);
  const parsed = productSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const row = toRow(parsed.data);

  if (values.id) {
    const { data, error } = await client
      .from("products")
      .update(row)
      .eq("id", values.id)
      .select("id");
    if (error || data.length === 0) return failed(error, values);
    updateTag(CATALOGUE_TAG);
    return { success: "Le produit est enregistré.", values };
  }

  const slug = slugify(row.title);
  if (!slug) {
    return {
      values,
      error: "Vérifiez les champs signalés.",
      fieldErrors: { title: ["Utilisez au moins une lettre ou un chiffre."] },
    };
  }
  const { data, error } = await client
    .from("products")
    // Type et taille seront remplis à l'envoi du fichier.
    .insert({ ...row, slug, file_type: "", file_size: "" })
    .select("id")
    .single();
  if (error?.code === UNIQUE_VIOLATION) {
    return {
      values,
      error: "Vérifiez les champs signalés.",
      fieldErrors: { title: ["Un autre produit porte déjà ce titre."] },
    };
  }
  if (error) return failed(error, values);
  redirect(`/admin/produits/${data.id}`);
}

export async function setProductStatus(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireAdmin("/admin/produits");
  const status = z
    .enum(["publie", "archive"])
    .safeParse(formData.get("status")).data;
  const product = await getAdminProduct(user, text(formData, "id"));
  if (!status || !product) return { error: UNAVAILABLE };
  if (status === "publie" && product.versions.length === 0) {
    return { error: "Envoyez d’abord le fichier vendu." };
  }
  const { error } = await user.client
    .from("products")
    .update({
      status,
      // La date de première mise en vente ne change plus ensuite.
      published_at:
        product.publishedAt || new Date().toISOString().slice(0, 10),
    })
    .eq("id", product.id);
  if (error) return failed(error);
  updateTag(CATALOGUE_TAG);
  return {
    success:
      status === "publie"
        ? "Le produit est en vente."
        : "Le produit n’est plus en vente. Les acheteurs gardent leur accès.",
  };
}

const uploadSchema = z.object({
  productId: id,
  kind: z.enum(["couverture", "fichier"]),
  name: z.string().max(300),
  size: z.number().int().positive(),
});

export type PreparedUpload =
  | { ok: true; url: string; path: string; mimeType: string }
  | { ok: false; error: string };

/**
 * Le fichier va directement du navigateur à Supabase, sans passer par le site :
 * Vercel limite la taille des envois. Cette adresse ne sert qu'une fois.
 */
export async function prepareUpload(
  input: z.input<typeof uploadSchema>,
): Promise<PreparedUpload> {
  const { client } = await requireAdmin("/admin/produits");
  const parsed = uploadSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Ce fichier est vide." };
  const { productId, kind, name, size } = parsed.data;
  const { bucket, maxBytes, types } = uploadKinds[kind];

  const type = readFileType(kind, name);
  if (!type) {
    const accepted = Object.keys(types).join(", ").toUpperCase();
    return {
      ok: false,
      error: `Format refusé. Formats acceptés : ${accepted}.`,
    };
  }
  if (size > maxBytes) {
    return {
      ok: false,
      error: `Ce fichier dépasse ${formatSize(maxBytes)}.`,
    };
  }
  const path = `${productId}/${randomUUID()}.${type.extension}`;
  const { data, error } = await client.storage
    .from(bucket)
    .createSignedUploadUrl(path);
  if (error) {
    console.error("Envoi de fichier impossible", error);
    return { ok: false, error: UNAVAILABLE };
  }
  return { ok: true, url: data.signedUrl, path, mimeType: type.mimeType };
}

const finishSchema = z.object({
  productId: id,
  kind: z.enum(["couverture", "fichier"]),
  path: z.string().max(200),
});

/** Rattache le fichier reçu au produit, après l'avoir retrouvé chez Supabase. */
export async function finishUpload(
  input: z.input<typeof finishSchema>,
): Promise<{ error?: string }> {
  const user = await requireAdmin("/admin/produits");
  const { client } = user;
  const { productId, kind, path } = finishSchema.parse(input);
  const type = readFileType(kind, path);
  if (!type || !path.startsWith(`${productId}/`) || path.includes("..")) {
    return { error: UNAVAILABLE };
  }

  try {
    const bucket = client.storage.from(uploadKinds[kind].bucket);
    const [info, product] = await Promise.all([
      bucket.info(path),
      getAdminProduct(user, productId),
    ]);
    const { size } = unwrap(info);
    if (!size || !product) return { error: UNAVAILABLE };

    if (kind === "couverture") {
      const { cover_path: previous } = unwrap(
        await client
          .from("products")
          .select("cover_path")
          .eq("id", productId)
          .single(),
      );
      unwrap(
        await client
          .from("products")
          .update({ cover_path: path })
          .eq("id", productId)
          .select("id")
          .single(),
      );
      // Sans gravité en cas d'échec : l'ancienne image reste, inutilisée.
      if (previous) await bucket.remove([previous]);
    } else {
      // L'ancienne version est gardée, mais seule la dernière est livrée.
      unwrap(
        await client
          .from("product_files")
          .insert({
            product_id: productId,
            version: (product.versions[0]?.version ?? 0) + 1,
            storage_path: path,
            mime_type: type.mimeType,
            size_bytes: size,
          })
          .select("id")
          .single(),
      );
      unwrap(
        await client
          .from("products")
          .update({
            file_type: type.extension.toUpperCase(),
            file_size: formatSize(size),
          })
          .eq("id", productId)
          .select("id")
          .single(),
      );
    }
  } catch (error) {
    console.error("Fichier non rattaché", error);
    return { error: UNAVAILABLE };
  }
  updateTag(CATALOGUE_TAG);
  return {};
}

/** Commande complète, lue par le serveur une fois les droits vérifiés. */
async function findOrder(formData: FormData) {
  const user = await requireAdmin("/admin/commandes");
  const details = await getOrderDetails(user, text(formData, "reference"));
  const payment = details?.payments[0];
  const order =
    payment &&
    (await orderStore.findByPayment(payment.provider, payment.provider_ref));
  return { user, order };
}

/** Valide un paiement mis de côté, ou note un remboursement déjà fait. */
export async function decideOrder(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const { user, order } = await findOrder(formData);
  const status = z
    .enum(["payee", "remboursee"])
    .safeParse(formData.get("status")).data;
  if (!order || !status) return { error: UNAVAILABLE };
  if (formData.get("confirmation") !== "on") {
    return { error: "Cochez la case pour confirmer." };
  }
  const { data: changed, error } = await user.client.rpc("admin_update_order", {
    target_id: order.id,
    new_status: status,
  });
  if (error) return failed(error);
  refresh();
  if (!changed) return { error: "L’état de cette commande a déjà changé." };
  if (status === "payee") await notifyAbout({ ...order, status });
  return {
    success:
      status === "payee"
        ? "Paiement validé : le client a accès à ses fichiers."
        : "Remboursement noté : les fichiers sont fermés.",
  };
}

/** Paiement par WhatsApp : l'argent est arrivé, le client reçoit ses fichiers. */
export async function confirmOrderPayment(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const { user, order } = await findOrder(formData);
  if (!order) return { error: UNAVAILABLE };
  if (formData.get("confirmation") !== "on") {
    return { error: "Cochez la case pour confirmer." };
  }
  let paid;
  try {
    paid = await confirmPayment(order, user.id, orderStore);
  } catch (error) {
    return failed(error);
  }
  refresh();
  if (paid?.status !== "payee") {
    return { error: "L’état de cette commande a déjà changé." };
  }
  await notifyAbout(paid);
  return { success: "Paiement confirmé : le client a accès à ses fichiers." };
}

export async function recheckOrder(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const { order } = await findOrder(formData);
  const provider = getPaymentProvider();
  if (!order || !provider) return { error: UNAVAILABLE };
  if (order.payment.provider !== provider.name) {
    return { error: "Cette commande vient d’un autre prestataire." };
  }
  try {
    const updated = await verifyOrder(order, "rapprochement", {
      store: orderStore,
      provider,
      onSettled,
    });
    refresh();
    return {
      success:
        updated.status === order.status
          ? "Rien de nouveau chez le prestataire."
          : "L’état de la commande a été mis à jour.",
    };
  } catch (error) {
    console.error("Vérification impossible", error);
    return { error: "Le prestataire ne répond pas. Réessayez plus tard." };
  }
}

export async function resendReceipt(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const { order } = await findOrder(formData);
  if (order?.status !== "payee") return { error: UNAVAILABLE };
  try {
    const { store, send, siteUrl } = emailDependencies();
    const [token] = await createAccessTokens([order], store);
    await send(order.email, messages.recu(order, accessUrl(siteUrl, token)));
    await store.markReceiptSent(order.id);
  } catch (error) {
    return failed(error);
  }
  refresh();
  return { success: `Reçu renvoyé à ${order.email}.` };
}

export async function moderateReview(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const { client } = await requireAdmin("/admin/avis");
  const parsed = z
    .object({ id, status: z.enum(["publie", "refuse"]) })
    .safeParse({ id: formData.get("id"), status: formData.get("status") });
  if (!parsed.success) return { error: UNAVAILABLE };
  const { error } = await client
    .from("reviews")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.id);
  if (error) return failed(error);
  updateTag(CATALOGUE_TAG);
  return {};
}
