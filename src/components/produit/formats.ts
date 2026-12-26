import {
  BookOpen,
  GraduationCap,
  LayoutTemplate,
  type LucideIcon,
} from "lucide-react";
import type { ProductFormat } from "@/lib/data/types";

export const formats: Record<
  ProductFormat,
  { label: string; plural: string; icon: LucideIcon }
> = {
  ebook: { label: "E-book", plural: "E-books", icon: BookOpen },
  formation: { label: "Formation", plural: "Formations", icon: GraduationCap },
  modele: { label: "Modèle", plural: "Modèles", icon: LayoutTemplate },
};
