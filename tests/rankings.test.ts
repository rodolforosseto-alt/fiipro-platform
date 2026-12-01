import { test } from "node:test";
import assert from "node:assert/strict";

import { definicaoRanking, ordenarRanking, topHome } from "../src/lib/rankings.ts";

const fundos = [
  { ticker: "CACR11", nome: "Canuma", numero_cotistas: 22756, dy_12m: 82, pvp: 0.11, patrimonio: 432e6, liquidez_media_diaria: 1e6 },
  { ticker: "HGLG11", nome: "CSHG Log", numero_cotistas: 633787, dy_12m: 9.21, pvp: 0.89, patrimonio: 7.66e9, liquidez_media_diaria: 15e6 },
  { ticker: "MXRF11", nome: "Maxi Renda", numero_cotistas: 1600000, dy_12m: 13.28, pvp: 1.01, patrimonio: 5.2e9, liquidez_media_diaria: 29e6 },
  { ticker: "PEQN11", nome: "Pequeno", numero_cotistas: 500, dy_12m: 15, pvp: 0.8, patrimonio: null, liquidez_media_diaria: null },
];

test("ranking completo de DY inclui todos, com alerta nos fora do comum", () => {
  const r = ordenarRanking(fundos, definicaoRanking("dy"));
  assert.deepEqual(r.map((l) => l.fundo.ticker), ["CACR11", "PEQN11", "MXRF11", "HGLG11"]);
  assert.equal(r[0].alertas.length, 2);
  assert.equal(r[0].posicao, 1);
});

test("top da home de DY tira fora do comum e fundos com menos de 10 mil cotistas", () => {
  const r = topHome(fundos, definicaoRanking("dy"));
  assert.deepEqual(r.map((l) => l.fundo.ticker), ["MXRF11", "HGLG11"]);
});

test("P/VP ordena do menor para o maior", () => {
  const r = topHome(fundos, definicaoRanking("pvp"));
  assert.deepEqual(r.map((l) => l.fundo.ticker), ["HGLG11", "MXRF11"]);
});

test("patrimônio e liquidez ignoram fundos sem o dado e não cortam fora do comum", () => {
  assert.deepEqual(topHome(fundos, definicaoRanking("patrimonio")).map((l) => l.fundo.ticker), ["HGLG11", "MXRF11", "CACR11"]);
  assert.deepEqual(topHome(fundos, definicaoRanking("liquidez")).map((l) => l.fundo.ticker), ["MXRF11", "HGLG11", "CACR11"]);
});

test("ranking desconhecido cai no de DY", () => {
  assert.equal(definicaoRanking("xyz").id, "dy");
});
