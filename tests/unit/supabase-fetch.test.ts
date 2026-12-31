import { afterEach, expect, it, vi } from "vitest";
import { fetchWithTimeout } from "@/lib/supabase/clients";

afterEach(() => vi.restoreAllMocks());

const answer = (body: string, type: string, status: number) => {
  vi.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response(body, { status, headers: { "content-type": type } }),
  );
  return vi.spyOn(console, "error").mockImplementation(() => {});
};

it("signale une page HTML reçue à la place de Supabase", async () => {
  const page = "<!doctype html><title>Accès refusé</title>";
  const log = answer(page, "text/html; charset=UTF-8", 403);
  const response = await fetchWithTimeout("https://base.example/auth/v1/token");
  expect(log).toHaveBeenCalledWith(
    "Supabase a répondu par une page HTML",
    expect.objectContaining({ status: 403, title: "Accès refusé" }),
  );
  // La réponse reste lisible par le client Supabase.
  expect(await response.text()).toBe(page);
});

it("ne signale pas une réponse normale", async () => {
  const log = answer('{"code":"invalid_credentials"}', "application/json", 400);
  await fetchWithTimeout("https://base.example/auth/v1/token");
  expect(log).not.toHaveBeenCalled();
});
