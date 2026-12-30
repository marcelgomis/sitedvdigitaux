/* Chargé avant le site de test : ses appels à PayDunya vont au faux serveur. */
const PAYDUNYA = "https://app.paydunya.com/";
const originalFetch = globalThis.fetch;

globalThis.fetch = (input, init) =>
  typeof input === "string" && input.startsWith(PAYDUNYA)
    ? originalFetch(input.replace(PAYDUNYA, "http://localhost:3102/"), init)
    : originalFetch(input, init);
