import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { parseEnv } from "@/lib/env";
import type { EmailContent } from "./messages";

const OUTBOX = ".emails";

/** Envoie avec Resend. En local et sans clé, écrit l'e-mail dans un fichier. */
export async function sendEmail(to: string, content: EmailContent) {
  const env = parseEnv(process.env);
  if (!env.RESEND_API_KEY) {
    if (env.VERCEL_ENV) throw new Error("RESEND_API_KEY manque");
    const { subject, text } = content;
    await mkdir(OUTBOX, { recursive: true });
    await writeFile(
      `${OUTBOX}/${Date.now()}-${randomUUID()}.txt`,
      `À : ${to}\nObjet : ${subject}\n\n${text}`,
    );
    return;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from: env.EMAIL_FROM, to: [to], ...content }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new Error(`Resend : ${response.status} ${await response.text()}`);
  }
}
