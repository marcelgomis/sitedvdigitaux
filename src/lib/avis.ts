"use server";

import { refresh } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { type FormState, invalid, text, UNAVAILABLE } from "@/lib/formulaire";
import { reviewSchema } from "@/lib/validation/produit";

/** La base vérifie que le client a bien acheté ce produit. */
export async function submitReview(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const { client } = await requireUser("/compte/achats");
  const values = {
    slug: text(formData, "slug"),
    rating: text(formData, "rating"),
    text: text(formData, "text"),
  };
  const parsed = reviewSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const { data: accepted, error } = await client.rpc("submit_review", {
    product_slug: parsed.data.slug,
    new_rating: parsed.data.rating,
    new_text: parsed.data.text,
  });
  if (error) {
    console.error("Avis non enregistré", error);
    return { error: UNAVAILABLE, values };
  }
  if (!accepted) {
    return { error: "Seuls les acheteurs peuvent donner leur avis.", values };
  }
  refresh();
  return {
    success: "Merci ! Votre avis sera publié après vérification.",
    values,
  };
}
