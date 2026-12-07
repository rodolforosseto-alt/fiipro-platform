// Destino depois do login. Rodar com: npm test
import { test } from "node:test";
import assert from "node:assert/strict";

import { caminhoSeguro } from "../src/lib/auth-redirect.ts";

test("aceita caminhos internos", () => {
  assert.equal(caminhoSeguro("/fundos/HGLG11"), "/fundos/HGLG11");
  assert.equal(caminhoSeguro("/meus-fundos"), "/meus-fundos");
});

test("recusa destinos externos ou vazios", () => {
  for (const d of [null, undefined, "", "https://golpe.com", "//golpe.com", "/\\golpe.com", "fundos"]) {
    assert.equal(caminhoSeguro(d), "/meus-fundos", String(d));
  }
});
