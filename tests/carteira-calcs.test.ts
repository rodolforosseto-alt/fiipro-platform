// Testes dos cálculos da carteira. Rodar com: npm test
import { test } from "node:test";
import assert from "node:assert/strict";

import { calcularCarteira, lerNumeroBR, validarPosicao } from "../src/lib/carteira-calcs.ts";

const perto = (a: number | null, b: number, msg?: string) => {
  assert.ok(a != null && Math.abs(a - b) < 1e-6, `${msg ?? ""} esperado ${b}, veio ${a}`);
};

test("posição com ganho, renda e número mágico", () => {
  const r = calcularCarteira([
    { fundo_id: "1", ticker: "HGLG11", segmento: "Logística", quantidade: 100, preco_medio: 150, cotacao: 160, ultimo_dividendo: 1.1 },
  ]);
  const p = r.posicoes[0];
  perto(p.investido, 15000);
  perto(p.valorAtual, 16000);
  perto(p.resultado, 1000);
  perto(p.resultadoPct, (1000 / 15000) * 100);
  perto(p.rendaMensal, 110);
  perto(p.yieldSobreCusto, (1.1 * 12 / 150) * 100);
  assert.equal(p.numeroMagico, 146);
  assert.equal(p.faltamParaMagico, 46);
  perto(p.peso, 100);
});

test("totais, pesos e segmentos", () => {
  const r = calcularCarteira([
    { fundo_id: "1", ticker: "AAAA11", segmento: "Logística", quantidade: 10, preco_medio: 100, cotacao: 120, ultimo_dividendo: 1 },
    { fundo_id: "2", ticker: "BBBB11", segmento: "Papel", quantidade: 100, preco_medio: 10, cotacao: 8, ultimo_dividendo: 0.1 },
    { fundo_id: "3", ticker: "CCCC11", segmento: "Logística", quantidade: 5, preco_medio: 40, cotacao: 40, ultimo_dividendo: null },
  ]);
  perto(r.investido, 1000 + 1000 + 200);
  perto(r.valorAtual, 1200 + 800 + 200);
  perto(r.resultado, 0);
  perto(r.rendaMensal, 10 + 10);
  assert.deepEqual(
    r.porSegmento.map((s) => [s.segmento, Math.round(s.peso * 100) / 100]),
    [
      ["Logística", 63.64],
      ["Papel", 36.36],
    ],
  );
  assert.equal(r.posicoes[0].ticker, "AAAA11");
  assert.equal(r.posicoes.find((p) => p.ticker === "CCCC11")?.numeroMagico, null);
});

test("fundo sem cotação fica fora do valor atual e do resultado", () => {
  const r = calcularCarteira([
    { fundo_id: "1", ticker: "AAAA11", quantidade: 10, preco_medio: 100, cotacao: 110, ultimo_dividendo: 1 },
    { fundo_id: "2", ticker: "CARE11", quantidade: 50, preco_medio: 2, cotacao: null, ultimo_dividendo: null },
  ]);
  perto(r.valorAtual, 1100);
  perto(r.resultado, 100);
  perto(r.investido, 1100);
  assert.deepEqual(r.semCotacao, ["CARE11"]);
  assert.equal(r.posicoes[1].segmento, "Sem segmento");
});

test("carteira vazia", () => {
  const r = calcularCarteira([]);
  assert.equal(r.valorAtual, 0);
  assert.equal(r.resultadoPct, null);
  assert.equal(r.yieldSobreCusto, null);
});

test("lerNumeroBR aceita formatos comuns", () => {
  assert.equal(lerNumeroBR("1.234,56"), 1234.56);
  assert.equal(lerNumeroBR("98,5"), 98.5);
  assert.equal(lerNumeroBR("98.5"), 98.5);
  assert.equal(lerNumeroBR("R$ 10,00"), 10);
  assert.equal(lerNumeroBR("150"), 150);
  assert.equal(lerNumeroBR("1.000"), 1000);
  assert.equal(lerNumeroBR("12.345.678"), 12345678);
  assert.ok(Number.isNaN(lerNumeroBR("abc")));
  assert.ok(Number.isNaN(lerNumeroBR("-5")));
});

test("validarPosicao", () => {
  assert.deepEqual(validarPosicao("100", "98,50"), { ok: true, dados: { quantidade: 100, precoMedio: 98.5 } });
  assert.equal(validarPosicao("10,5", "98").ok, false);
  assert.equal(validarPosicao("0", "98").ok, false);
  assert.equal(validarPosicao("10", "").ok, false);
});
