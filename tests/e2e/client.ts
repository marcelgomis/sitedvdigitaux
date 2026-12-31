import { randomInt } from "node:crypto";
import { test as base } from "@playwright/test";
import {
  canUseAccounts,
  createAccount,
  removeAccounts,
  signIn,
} from "./comptes";

const part = () => randomInt(1, 255);

/**
 * Test fait par un client connecté, car un compte est obligatoire pour
 * acheter. Sans Supabase, il n'y a pas de comptes et l'achat reste ouvert.
 */
export const testAsCustomer = base.extend<{ customer: void }>({
  // Une adresse par test : les limites d'essais ne se mélangent pas.
  extraHTTPHeaders: async ({}, provide) => {
    await provide({ "x-forwarded-for": `10.${part()}.${part()}.${part()}` });
  },
  customer: [
    async ({ page }, provide) => {
      if (!canUseAccounts) return provide();
      const account = await createAccount();
      try {
        await signIn(page, account);
        await provide();
      } finally {
        await removeAccounts(account);
      }
    },
    { auto: true },
  ],
});
