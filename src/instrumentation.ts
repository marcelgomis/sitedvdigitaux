import type { Instrumentation } from "next";

const ONE_HOUR = 60 * 60 * 1000;
let lastAlert = -Infinity;

/**
 * Prévient le vendeur quand une page plante, au plus une fois par heure et par
 * serveur. Le détail reste dans le journal de Vercel : l'e-mail ne reprend ni
 * l'adresse complète ni le message, qui peuvent contenir la saisie d'un client.
 */
export const onRequestError: Instrumentation.onRequestError = async (
  error,
  _request,
  { routePath },
) => {
  if (process.env.NEXT_RUNTIME === "edge") return;
  try {
    const { parseEnv } = await import("@/lib/env");
    const { ALERT_EMAIL } = parseEnv(process.env);
    if (!ALERT_EMAIL || Date.now() - lastAlert < ONE_HOUR) return;
    lastAlert = Date.now();

    const { sendEmail } = await import("@/lib/email");
    const { messages } = await import("@/lib/email/messages");
    const digest =
      typeof error === "object" && error !== null && "digest" in error
        ? String(error.digest)
        : undefined;
    await sendEmail(ALERT_EMAIL, messages.panne(routePath, digest));
  } catch (failure) {
    console.error("Alerte non envoyée", failure);
  }
};
