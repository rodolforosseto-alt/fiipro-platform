// Testes da busca, filtro e ordenação da lista de fundos. Rodar com: npm test
import { test } from "node:test";
import assert from "node:assert/strict";

import { filtrarFundos, normalizar, ordenarFundos, segmentosDaLista } from "../src/lib/lista-fundos.ts";

const fundos = [
  { ticker: "HGLG11", nome: "CSHG Logística", segmento: "Logística", dy_12m: 9.2, pvp: 0.95, numero_cotistas: 400000 },
  { ticker: "MXRF11", nome: "Maxi Renda", segmento: "Papel", dy_12m: 12.1, pvp: 1.02, numero_cotistas: 1200000 },
  { ticker: "XPLG11", nome: "XP Log", segmento: "Logística", dy_12m: null, pvp: 0, numero_cotistas: null },
  { ticker: "KNCR11", nome: "Kinea Rendimentos", segmento: "Papel", dy_12m: "11.5", pvp: "1.01", numero_cotistas: 300000 },
];

test("normalizar tira acento e caixa", () => {
  assert.equal(normalizar("  Logística "), "logistica");
});

test("busca por ticker ou nome, sem acento", () => {
  assert.deepEqual(filtrarFundos(fundos, "logistica", null).map((f) => f.ticker), ["HGLG11"]);
  assert.deepEqual(filtrarFundos(fundos, "mxrf", null).map((f) => f.ticker), ["MXRF11"]);
  assert.equal(filtrarFundos(fundos, "", null).length, 4);
});

test("filtro por segmento combinado com busca", () => {
  assert.deepEqual(filtrarFundos(fundos, "", "Papel").map((f) => f.ticker), ["MXRF11", "KNCR11"]);
  assert.deepEqual(filtrarFundos(fundos, "kinea", "Papel").map((f) => f.ticker), ["KNCR11"]);
});

test("segmentos com contagem", () => {
  assert.deepEqual(segmentosDaLista(fundos), [
    { segmento: "Logística", total: 2 },
    { segmento: "Papel", total: 2 },
  ]);
});

test("ordenação numérica com ausentes no fim, nos dois sentidos", () => {
  assert.deepEqual(ordenarFundos(fundos, "dy_12m", "desc").map((f) => f.ticker), ["MXRF11", "KNCR11", "HGLG11", "XPLG11"]);
  assert.deepEqual(ordenarFundos(fundos, "dy_12m", "asc").map((f) => f.ticker), ["HGLG11", "KNCR11", "MXRF11", "XPLG11"]);
  // P/VP 0 conta como ausente
  assert.deepEqual(ordenarFundos(fundos, "pvp", "asc").map((f) => f.ticker), ["HGLG11", "KNCR11", "MXRF11", "XPLG11"]);
});

test("ordenação por ticker e sem alterar a original", () => {
  const copia = [...fundos];
  assert.deepEqual(ordenarFundos(fundos, "ticker", "asc").map((f) => f.ticker), ["HGLG11", "KNCR11", "MXRF11", "XPLG11"]);
  assert.deepEqual(fundos, copia);
});
