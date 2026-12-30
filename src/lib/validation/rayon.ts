import { z } from "zod";
import { required } from "./produit";

export const categorySchema = z.object({
  name: required(60),
  description: required(160),
  position: z.coerce
    .number("Indiquez un nombre.")
    .int("Indiquez un nombre entier.")
    .min(0, "Indiquez un nombre positif.")
    .max(999, "999 au maximum."),
});
