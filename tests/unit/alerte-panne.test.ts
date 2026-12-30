import { beforeEach, expect, it, vi } from "vitest";

const sendEmail = vi.fn();
vi.mock("@/lib/email", () => ({ sendEmail }));

type Report = typeof import("@/instrumentation").onRequestError;
type Args = Parameters<Report>;
const request: Args[1] = {
  path: "/recherche?q=texte-du-client",
  method: "GET",
  headers: {},
};
const context = { routePath: "/recherche" } as Args[2];
const error = Object.assign(new Error("détail interne"), { digest: "123" });

beforeEach(() => {
  vi.resetModules();
  vi.unstubAllEnvs();
  sendEmail.mockReset();
});

it("prévient une fois par heure, sans donnée du client", async () => {
  vi.stubEnv("ALERT_EMAIL", "vendeur@example.com");
  const { onRequestError } = await import("@/instrumentation");
  await onRequestError(error, request, context);
  await onRequestError(error, request, context);

  expect(sendEmail).toHaveBeenCalledOnce();
  const [to, content] = sendEmail.mock.calls[0];
  expect(to).toBe("vendeur@example.com");
  expect(content.text).toContain("123");
  expect(content.html).not.toContain("Si un bouton");
  expect(JSON.stringify(content)).not.toMatch(/texte-du-client|détail interne/);
});

it("reste muet sans adresse d'alerte", async () => {
  vi.stubEnv("ALERT_EMAIL", "");
  const { onRequestError } = await import("@/instrumentation");
  await onRequestError(error, request, context);
  expect(sendEmail).not.toHaveBeenCalled();
});

it("n'aggrave pas la panne si l'e-mail ne part pas", async () => {
  vi.stubEnv("ALERT_EMAIL", "vendeur@example.com");
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  sendEmail.mockRejectedValue(new Error("hors service"));
  const { onRequestError } = await import("@/instrumentation");
  await expect(
    onRequestError(error, request, context),
  ).resolves.toBeUndefined();
});
