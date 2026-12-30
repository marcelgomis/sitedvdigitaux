"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/session";
import { CATALOGUE_TAG } from "@/lib/data";
import { type FormState, invalid, text, UNAVAILABLE } from "@/lib/formulaire";
import { slugify } from "@/lib/validation/produit";
import { categorySchema } from "@/lib/validation/rayon";

const UNIQUE_VIOLATION = "23505";
/** Un produit utilise encore le rayon. Le code dépend de la version de Postgres. */
const STILL_USED = ["23503", "23001"];

/** Crée un rayon, ou enregistre un rayon existant. */
export async function saveCategory(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const { client } = await requireAdmin("/admin/rayons");
  const id = text(formData, "id");
  const values = {
    name: text(formData, "name"),
    description: text(formData, "description"),
    position: text(formData, "position"),
  };
  const parsed = categorySchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);

  if (id) {
    // L'adresse du rayon ne change pas : des liens peuvent déjà circuler.
    const { data, error } = await client
      .from("categories")
      .update(parsed.data)
      .eq("id", id)
      .select("id");
    if (error || data.length === 0) {
      console.error("Rayon non enregistré", error);
      return { error: UNAVAILABLE, values };
    }
    updateTag(CATALOGUE_TAG);
    return { success: "Le rayon est enregistré.", values };
  }

  const nameError = (message: string): FormState => ({
    values,
    error: "Vérifiez les champs signalés.",
    fieldErrors: { name: [message] },
  });
  const slug = slugify(parsed.data.name);
  if (!slug) return nameError("Utilisez au moins une lettre ou un chiffre.");
  const { error } = await client
    .from("categories")
    .insert({ ...parsed.data, slug });
  if (error?.code === UNIQUE_VIOLATION) {
    return nameError("Un autre rayon porte déjà ce nom.");
  }
  if (error) {
    console.error("Rayon non créé", error);
    return { error: UNAVAILABLE, values };
  }
  updateTag(CATALOGUE_TAG);
  redirect("/admin/rayons");
}

export async function deleteCategory(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const { client } = await requireAdmin("/admin/rayons");
  if (formData.get("confirmation") !== "on") {
    return { error: "Cochez la case pour confirmer." };
  }
  const { data, error } = await client
    .from("categories")
    .delete()
    .eq("id", text(formData, "id"))
    .select("id");
  if (error && STILL_USED.includes(error.code)) {
    return {
      error:
        "Ce rayon contient encore des produits. Changez d’abord leur rayon.",
    };
  }
  if (error || data.length === 0) {
    console.error("Rayon non supprimé", error);
    return { error: UNAVAILABLE };
  }
  updateTag(CATALOGUE_TAG);
  redirect("/admin/rayons");
}
