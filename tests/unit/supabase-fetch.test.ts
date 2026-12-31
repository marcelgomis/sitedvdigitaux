import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchWithTimeout } from "@/lib/supabase/clients";
import { forwardVisitor } from "@/lib/supabase/session";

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

describe("adresse du visiteur", () => {
  const send = async (path: string, address: string, token = "publique") => {
    answer("{}", "application/json", 200);
    const config = {
      url: "https://base.example",
      publishableKey: "publique",
      secretKey: "secrete",
    };
    await forwardVisitor(config, address)(`https://base.example${path}`, {
      headers: { apikey: "publique", Authorization: `Bearer ${token}` },
    });
    return new Headers(vi.mocked(fetch).mock.calls[0][1]?.headers);
  };

  it("accompagne la clé secrète pour les comptes", async () => {
    const headers = await send("/auth/v1/token", "192.0.2.1");
    expect(headers.get("apikey")).toBe("secrete");
    expect(headers.get("authorization")).toBe("Bearer secrete");
    expect(headers.get("sb-forwarded-for")).toBe("192.0.2.1");
  });

  it("laisse au client connecté son propre jeton", async () => {
    const headers = await send("/auth/v1/user", "192.0.2.1", "jeton");
    expect(headers.get("authorization")).toBe("Bearer jeton");
  });

  it("n'utilise jamais la clé secrète pour les données", async () => {
    for (const path of ["/rest/v1/orders", "/storage/v1/object/x"]) {
      const headers = await send(path, "192.0.2.1");
      expect(headers.get("apikey")).toBe("publique");
      expect(headers.get("authorization")).toBe("Bearer publique");
      expect(headers.has("sb-forwarded-for")).toBe(false);
    }
  });

  it("garde la clé publique si l'adresse est inconnue", async () => {
    const headers = await send("/auth/v1/token", "");
    expect(headers.get("apikey")).toBe("publique");
  });
});
