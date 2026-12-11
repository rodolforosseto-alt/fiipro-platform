// Testes da validação das visitas de campanha (utm). Rodar com: npm test
import { test } from "node:test";
import assert from "node:assert/strict";

import { chaveSessaoCampanha, lerCampanhaDaUrl, resumirCampanhas, validarVisitaCampanha } from "../src/lib/campanha.ts";

test("lerCampanhaDaUrl: link do ManyChat", () => {
  const dados = lerCampanhaDaUrl("?fundo=HGLG11&utm_source=instagram&utm_campaign=bola_hglg11", "/calculadora");
  assert.deepEqual(dados, {
    pagina: "/calculadora",
    utm_source: "instagram",
    utm_campaign: "bola_hglg11",
    fundo: "HGLG11",
  });
});

test("lerCampanhaDaUrl: sem utm não registra", () => {
  assert.equal(lerCampanhaDaUrl("?fundo=MXRF11", "/calculadora"), null);
  assert.equal(lerCampanhaDaUrl("", "/"), null);
});

test("validarVisitaCampanha: normaliza e aceita", () => {
  const v = validarVisitaCampanha({
    pagina: "/calculadora",
    utm_source: " Instagram ",
    utm_campaign: "MIL_MXRF11",
    fundo: "mxrf11",
  });
  assert.deepEqual(v, {
    pagina: "/calculadora",
    utm_source: "instagram",
    utm_medium: null,
    utm_campaign: "mil_mxrf11",
    utm_content: null,
    fundo: "MXRF11",
  });
});

test("validarVisitaCampanha: descarta valores estranhos sem perder o resto", () => {
  const v = validarVisitaCampanha({
    pagina: "/calculadora",
    utm_source: "instagram",
    utm_campaign: "<script>",
    utm_medium: "x".repeat(101),
    fundo: "ABC",
  });
  assert.equal(v?.utm_source, "instagram");
  assert.equal(v?.utm_campaign, null);
  assert.equal(v?.utm_medium, null);
  assert.equal(v?.fundo, null);
});

test("validarVisitaCampanha: rejeita sem origem/campanha ou página externa", () => {
  assert.equal(validarVisitaCampanha({ pagina: "/calculadora" }), null);
  assert.equal(validarVisitaCampanha({ pagina: "https://outro.site", utm_source: "instagram" }), null);
  assert.equal(validarVisitaCampanha({ pagina: "//outro.site", utm_source: "instagram" }), null);
  assert.equal(validarVisitaCampanha({ utm_source: "instagram" }), null);
});

test("chaveSessaoCampanha: muda por campanha e página", () => {
  const a = chaveSessaoCampanha({ pagina: "/calculadora", utm_source: "instagram", utm_campaign: "bio" });
  const b = chaveSessaoCampanha({ pagina: "/calculadora", utm_source: "instagram", utm_campaign: "mil_mxrf11" });
  assert.notEqual(a, b);
});

test("resumirCampanhas: agrupa e ordena", () => {
  const r = resumirCampanhas([
    { utm_source: "instagram", utm_campaign: "mil_mxrf11" },
    { utm_source: "instagram", utm_campaign: "bola_knri11" },
    { utm_source: "instagram", utm_campaign: "mil_mxrf11" },
    { utm_source: null, utm_campaign: "bio" },
  ]);
  assert.deepEqual(r, [
    { origem: "instagram", campanha: "mil_mxrf11", visitas: 2 },
    { origem: "(sem origem)", campanha: "bio", visitas: 1 },
    { origem: "instagram", campanha: "bola_knri11", visitas: 1 },
  ]);
});
