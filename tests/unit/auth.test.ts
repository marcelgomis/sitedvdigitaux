import { describe, expect, it } from "vitest";
import { readMarker } from "@/lib/auth/marker";
import {
  checkoutPath,
  isProtected,
  loginPath,
  safeNext,
  withNext,
} from "@/lib/auth/paths";
import { messages } from "@/lib/email/messages";
import {
  linkSchema,
  passwordSchema,
  signUpSchema,
} from "@/lib/validation/compte";

describe("page ouverte après la connexion", () => {
  it.each([
    "/compte",
    "/compte/achats",
    "/admin/produits?page=2",
    "/commande",
    "/commande?produit=guide",
  ])("accepte %s", (path) => expect(safeNext(path)).toBe(path));

  it.each([
    "https://pirate.example/compte",
    "//pirate.example/compte",
    "/\\pirate.example/compte",
    "\t//pirate.example/compte",
    "javascript:alert(1)",
    "/compte/../../connexion",
    "/comptes",
    "/produits",
    "/commande/acces/jeton",
    "",
    undefined,
    ["/admin", "/compte"],
  ])("remplace %o par le compte", (value) => {
    expect(safeNext(value)).toBe("/compte");
  });

  it("garde l'adresse demandée dans le lien de connexion", () => {
    const url = new URL(loginPath("/admin/produits?page=2"), "http://x.test");
    expect(url.pathname).toBe("/connexion");
    expect(safeNext(url.searchParams.get("suite"))).toBe(
      "/admin/produits?page=2",
    );
  });

  it("garde la commande pendant l'inscription", () => {
    const path = withNext("/inscription", checkoutPath("guide"));
    expect(path).toBe("/inscription?suite=%2Fcommande%3Fproduit%3Dguide");
    expect(withNext("/inscription", safeNext(undefined))).toBe("/inscription");
    expect(checkoutPath()).toBe("/commande");
  });

  it("reconnaît les pages réservées", () => {
    expect(isProtected("/admin")).toBe(true);
    expect(isProtected("/compte/achats")).toBe(true);
    expect(isProtected("/administration")).toBe(false);
  });
});

it("lit le repère de connexion parmi les autres cookies", () => {
  expect(readMarker("a=1; connecte=0123456789abcdef; b=2")).toBe(
    "0123456789abcdef",
  );
  expect(readMarker("deconnecte=0123456789abcdef")).toBeUndefined();
  expect(readMarker("connecte=autre")).toBeUndefined();
});

describe("mot de passe", () => {
  const check = (password: string, confirmation = password) =>
    passwordSchema.safeParse({ password, confirmation }).success;

  it("demande 10 caractères, 72 octets au plus, saisis deux fois", () => {
    expect(check("a".repeat(9))).toBe(false);
    expect(check("a".repeat(10))).toBe(true);
    expect(check("a".repeat(72))).toBe(true);
    expect(check("é".repeat(37))).toBe(false);
    expect(check("a".repeat(10), "b".repeat(10))).toBe(false);
  });

  it("suit les mêmes règles à l'inscription", () => {
    const signUp = (password: string, confirmation = password) =>
      signUpSchema.safeParse({
        name: "Awa",
        email: "awa@example.com",
        password,
        confirmation,
      }).success;
    expect(signUp("a".repeat(10))).toBe(true);
    expect(signUp("a".repeat(9))).toBe(false);
    expect(signUp("a".repeat(10), "b".repeat(10))).toBe(false);
  });
});

it("n'accepte que les liens de confirmation prévus", () => {
  const token = "a".repeat(56);
  expect(linkSchema.safeParse({ token }).success).toBe(true);
  expect(linkSchema.safeParse({ token: "court" }).success).toBe(false);
  expect(linkSchema.safeParse({ token: ["a"] }).success).toBe(false);
});

it("les e-mails contiennent le lien, protégé dans la version HTML", () => {
  const link = "https://exemple.sn/auth/confirm?suite=%2Fcommande&token=abc";
  const { bienvenue, motDePasse } = messages;
  for (const create of [bienvenue, motDePasse]) {
    const { subject, text, html } = create(link);
    expect(subject).not.toBe("");
    expect(text).toContain(link);
    expect(html).toContain(`href="${link.replace("&", "&amp;")}"`);
  }
});
