/*
 * Faux PayDunya pour les tests : mêmes adresses et mêmes réponses que la
 * documentation, plus une adresse /controle pour décider du résultat.
 */
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";

const API = "/sandbox-api/v1/checkout-invoice";
const invoices = new Map();

async function readBody(request) {
  let body = "";
  for await (const chunk of request) body += chunk;
  return body ? JSON.parse(body) : {};
}

const refused = { response_code: "42", response_text: "Facture inconnue" };

/** Rend un code HTTP et une réponse. */
function handle(method, path, body) {
  if (path === "/") return [200, {}];
  if (method === "POST" && path === `${API}/create`) {
    // Une adresse qui commence par « panne » simule un prestataire arrêté.
    if (body.invoice.customer.email.startsWith("panne")) return [500, {}];
    const token = randomUUID();
    invoices.set(token, { ...body, status: "pending" });
    return [
      200,
      {
        response_code: "00",
        response_text: `https://app.paydunya.com/sandbox-checkout/invoice/${token}`,
        token,
      },
    ];
  }
  if (path.startsWith(`${API}/confirm/`)) {
    const token = path.split("/").at(-1);
    const invoice = invoices.get(token);
    if (!invoice) return [200, refused];
    return [
      200,
      {
        response_code: "00",
        mode: "test",
        status: invoice.status,
        invoice: { token, total_amount: invoice.invoice.total_amount },
        custom_data: invoice.custom_data,
      },
    ];
  }
  if (path.startsWith("/controle/")) {
    const value = decodeURIComponent(path.slice("/controle/".length));
    if (method === "POST") {
      invoices.get(value).status = body.status;
      return [200, {}];
    }
    const tokens = [...invoices]
      .filter(([, { invoice }]) => invoice.customer.email === value)
      .map(([token]) => token);
    return [200, tokens];
  }
  return [404, {}];
}

createServer(async (request, response) => {
  const [status, answer] = handle(
    request.method,
    request.url,
    await readBody(request),
  );
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(JSON.stringify(answer));
}).listen(3102);
