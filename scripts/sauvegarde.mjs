/*
 * Copie toute la base dans un fichier du dossier « sauvegardes », ignoré par
 * Git : il contient les données des clients. L'offre gratuite de Supabase ne
 * fait aucune sauvegarde. Voir README.md pour la restauration.
 *
 * npm run sauvegarde             projet relié avec « supabase link »
 * npm run sauvegarde -- --local  base locale, utilisée par la CI
 */
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { backupQuery, restoreSql, tables } from "./sauvegarde-sql.mjs";

const [target = "--remote"] = process.argv.slice(2);
const QUERY_FILE = "supabase/.temp/sauvegarde.sql";
mkdirSync("supabase/.temp", { recursive: true });
writeFileSync(QUERY_FILE, backupQuery);

// Sans cible, l'outil Supabase prend la base locale.
const output = execSync(
  `npm run -s supabase -- db query --read-only --output-format json --file ${QUERY_FILE} ${target === "--local" ? "" : target}`,
  {
    encoding: "utf8",
    maxBuffer: 1024 ** 3,
    stdio: ["inherit", "pipe", "inherit"],
  },
);

/** La réponse de l'outil enveloppe la ligne : on la cherche par son nom. */
function findBackup(value) {
  if (typeof value !== "object" || value === null) return undefined;
  if ("sauvegarde" in value) {
    const found = value.sauvegarde;
    return typeof found === "string" ? JSON.parse(found) : found;
  }
  return Object.values(value).map(findBackup).find(Boolean);
}
const backup = findBackup(JSON.parse(output));
if (!backup) throw new Error("La base n'a rien rendu : aucune sauvegarde");

const date = new Date().toISOString().slice(0, 19).replace(/[T:]/g, "-");
const file = `sauvegardes/${date}.sql`;
mkdirSync("sauvegardes", { recursive: true });
writeFileSync(file, restoreSql(backup));
for (const table of tables) console.log(`${table} : ${backup[table].length}`);
console.log(`Sauvegarde écrite : ${file}`);
