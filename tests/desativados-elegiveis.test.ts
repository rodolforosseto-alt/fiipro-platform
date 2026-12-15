// Testes da prévia de fundos desativados que já passaram do limite de cotistas. Rodar com: npm test
import { test } from "node:test";
import assert from "node:assert/strict";

import { fundosParaAtivar } from "../src/lib/desativados-elegiveis.ts";

const desativados = [
  { id: "1", ticker: "AAAA11", nome: "Fundo A", numero_cotistas: 800 },
  { id: "2", ticker: "BBBB11", nome: "Fundo B", numero_cotistas: 500 },
  { id: "3", ticker: "CCCC11", nome: "Fundo C", numero_cotistas: null },
  { id: "4", ticker: "DDDD11", nome: "Fundo D", numero_cotistas: "950" },
  { id: "5", ticker: "EEEE11", nome: "Fundo E", numero_cotistas: 100 },
];

const api = [
  { ticker: "AAAA11", total_shareholders: 1200 },
  { ticker: "bbbb11", total_shareholders: 999 },
  { ticker: "CCCC11", total_shareholders: null },
  { ticker: "DDDD11", total_shareholders: "3000" },
  { ticker: "ZZZZ11", total_shareholders: 50000 },
];

test("fundosParaAtivar: só quem passou do limite, maior primeiro", () => {
  const r = fundosParaAtivar(desativados, api, 1000);
  assert.deepEqual(
    r.elegiveis.map((f) => [f.ticker, f.cotistasCadastro, f.cotistasApi]),
    [["DDDD11", 950, 3000], ["AAAA11", 800, 1200]],
  );
});

test("fundosParaAtivar: conta abaixo do limite e lista ausentes na API", () => {
  const r = fundosParaAtivar(desativados, api, 1000);
  assert.equal(r.abaixoDoLimite, 2); // BBBB11 (999) e CCCC11 (sem informação)
  assert.deepEqual(r.ausentesNaApi, ["EEEE11"]);
});

test("fundosParaAtivar: limite configurável", () => {
  assert.equal(fundosParaAtivar(desativados, api, 900).elegiveis.length, 3);
  assert.equal(fundosParaAtivar(desativados, api, 5000).elegiveis.length, 0);
});
