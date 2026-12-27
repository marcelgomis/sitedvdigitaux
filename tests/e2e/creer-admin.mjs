/*
 * Crée le compte administrateur utilisé par les tests navigateur et affiche ses
 * identifiants au format .env. Réservé à une base de développement.
 * Il devient administrateur seulement après l'ajout dans la table admins, à
 * faire en SQL : l'application n'a pas ce droit.
 */
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
const email = "e2e-admin@example.com";
const password = randomBytes(24).toString("base64url");
const { auth } = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const { error } = await auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: { name: "Admin de test" },
});
if (error) throw error;
console.log(`E2E_ADMIN_EMAIL=${email}\nE2E_ADMIN_PASSWORD=${password}`);
