// Testes da projeção da bola de neve. Rodar com: npm test
import { test } from "node:test";
import assert from "node:assert/strict";

import { cotasParaRenda, formatarPrazo, metaBolaDeNeve, projetarBolaDeNeve } from "../src/lib/bola-de-neve.ts";

test("meta: cotas para o dividendo mensal pagar uma cota", () => {
  assert.equal(metaBolaDeNeve(10, 0.1), 100);
  assert.equal(metaBolaDeNeve(10.5, 0.095), 111);
  assert.equal(metaBolaDeNeve(0, 0.1), 0);
  assert.equal(metaBolaDeNeve(10, 0), 0);
});

test("sem dividendo ou cotação não há projeção", () => {
  assert.equal(projetarBolaDeNeve({ cotasIniciais: 10, aporteMensal: 100, cotacao: 10, dividendo: 0 }), null);
});

test("quem já tem a meta chega em 0 meses", () => {
  const p = projetarBolaDeNeve({ cotasIniciais: 150, aporteMensal: 0, cotacao: 10, dividendo: 0.1 })!;
  assert.equal(p.meses, 0);
  assert.equal(p.final.cotas, 150);
});

test("sem reinvestir, só os aportes: 10 cotas por mês até 100", () => {
  const p = projetarBolaDeNeve({ cotasIniciais: 0, aporteMensal: 100, cotacao: 10, dividendo: 0.1, reinvestir: false })!;
  assert.equal(p.meses, 10);
  assert.equal(p.final.cotas, 100);
  assert.equal(p.final.totalAportado, 1000);
  // Dividendos recebidos (e gastos): 0 + 1 + 2 + ... + 9
  assert.ok(Math.abs(p.final.dividendosRecebidos - 45) < 1e-9);
});

test("reinvestir os dividendos encurta o prazo", () => {
  const com = projetarBolaDeNeve({ cotasIniciais: 0, aporteMensal: 100, cotacao: 10, dividendo: 0.1 })!;
  const sem = projetarBolaDeNeve({ cotasIniciais: 0, aporteMensal: 100, cotacao: 10, dividendo: 0.1, reinvestir: false })!;
  assert.ok(com.meses! <= sem.meses!);
  assert.ok(com.final.cotas >= 100);
  assert.ok(com.final.totalAportado <= sem.final.totalAportado);
});

test("sobra do mês fica para o seguinte (aporte menor que uma cota)", () => {
  // Aporte de 5 com cota a 10: compra uma cota a cada 2 meses.
  const p = projetarBolaDeNeve({ cotasIniciais: 0, aporteMensal: 5, cotacao: 10, dividendo: 1, reinvestir: false })!;
  assert.equal(p.meta, 10);
  assert.equal(p.meses, 20);
});

test("só reinvestindo, sem aporte, a meta também chega", () => {
  const p = projetarBolaDeNeve({ cotasIniciais: 50, aporteMensal: 0, cotacao: 10, dividendo: 0.1 })!;
  assert.ok(p.meses !== null && p.meses > 0);
  assert.ok(p.final.cotas >= 100);
  assert.equal(p.final.totalAportado, 0);
});

test("prazo acima do limite (meta de 1.000 cotas, 1 cota por mês) não atinge", () => {
  const p = projetarBolaDeNeve({ cotasIniciais: 0, aporteMensal: 10, cotacao: 10, dividendo: 0.01, reinvestir: false })!;
  assert.equal(p.meta, 1000);
  assert.equal(p.meses, null);
  assert.equal(p.final.mes, 600);
});

test("sem cotas e sem aporte não atinge; série vai até o limite", () => {
  const p = projetarBolaDeNeve({ cotasIniciais: 0, aporteMensal: 0, cotacao: 10, dividendo: 0.1, mesesMaximos: 36 })!;
  assert.equal(p.meses, null);
  assert.deepEqual(p.serie.map((s) => s.mes), [0, 12, 24, 36]);
});

test("série tem um ponto por ano e termina no mês da meta", () => {
  const q = projetarBolaDeNeve({ cotasIniciais: 0, aporteMensal: 50, cotacao: 10, dividendo: 0.1, reinvestir: false })!;
  assert.equal(q.meses, 20);
  assert.deepEqual(q.serie.map((s) => s.mes), [0, 12, 20]);
});

test("prazo por extenso", () => {
  assert.equal(formatarPrazo(0), "Você já chegou lá");
  assert.equal(formatarPrazo(1), "1 mês");
  assert.equal(formatarPrazo(11), "11 meses");
  assert.equal(formatarPrazo(12), "1 ano");
  assert.equal(formatarPrazo(27), "2 anos e 3 meses");
});

test("cotasParaRenda: R$ 1.000 com MXRF11 a R$ 0,095", () => {
  assert.equal(cotasParaRenda(1000, 0.095), 10527);
  assert.equal(cotasParaRenda(100, 0.1), 1000);
  assert.equal(cotasParaRenda(0, 0.1), 0);
  assert.equal(cotasParaRenda(1000, 0), 0);
});

test("metaCotas: projeção até uma quantidade escolhida", () => {
  // Sem reinvestir, 10 cotas por mês: 250 cotas em 25 meses.
  const p = projetarBolaDeNeve({ cotasIniciais: 0, aporteMensal: 100, cotacao: 10, dividendo: 0.1, reinvestir: false, metaCotas: 250 })!;
  assert.equal(p.meta, 250);
  assert.equal(p.meses, 25);
  assert.equal(p.final.cotas, 250);
  assert.ok(Math.abs(p.final.rendaMensal - 25) < 1e-9);
});

test("metaCotas: quem já tem a renda chega em 0 meses", () => {
  const p = projetarBolaDeNeve({ cotasIniciais: 1000, aporteMensal: 0, cotacao: 10, dividendo: 0.1, metaCotas: 1000 })!;
  assert.equal(p.meses, 0);
});

test("metaCotas: reinvestir chega antes", () => {
  const base = { cotasIniciais: 0, aporteMensal: 300, cotacao: 8.76, dividendo: 0.095, metaCotas: 10527 };
  const com = projetarBolaDeNeve({ ...base, reinvestir: true })!;
  const sem = projetarBolaDeNeve({ ...base, reinvestir: false })!;
  assert.ok(com.meses !== null && sem.meses !== null && com.meses < sem.meses);
});
