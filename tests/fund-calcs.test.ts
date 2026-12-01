// Testes dos cálculos da página do fundo. Rodar com: npm test
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  alertasDoFundo,
  cotacoes12m,
  dividendosPagos12m,
  limparCotacoes,
  normalizarComposicao,
  resumoCotacoes,
  resumoDividendos,
  retornoTotal12m,
  umAnoAntes,
} from "../src/lib/fund-calcs.ts";

const HOJE = "2026-11-30";

/** 12 pagamentos mensais no dia 15, de dez/2025 a nov/2026, mais um antigo e um futuro. */
function dividendosMensais(valor = 1.1) {
  const lista = [{ data_pagamento: "2025-11-14", valor: 9 }]; // fora da janela
  for (let i = 0; i < 12; i++) {
    const d = new Date(Date.UTC(2025, 11 + i, 15));
    lista.push({ data_pagamento: d.toISOString().slice(0, 10), valor });
  }
  lista.push({ data_pagamento: "2026-12-15", valor: 50 }); // anunciado, ainda não pago
  return lista;
}

/** Cotação diária (dias corridos) de 30/11/2025 até hoje, com valor dado por f(i). */
function cotacoesDiarias(f: (i: number) => number) {
  const lista = [];
  const inicio = Date.UTC(2025, 10, 30);
  for (let i = 0; i <= 365; i++) {
    const data = new Date(inicio + i * 86_400_000).toISOString().slice(0, 10);
    lista.push({ data, valor: f(i) });
  }
  return lista;
}

test("umAnoAntes", () => {
  assert.equal(umAnoAntes("2026-11-30"), "2025-11-30");
  assert.equal(umAnoAntes("2024-02-29"), "2023-03-01");
});

test("dividendos de 12 meses usam data, não quantidade, e ignoram os não pagos", () => {
  const pagos = dividendosPagos12m(dividendosMensais(), HOJE);
  assert.equal(pagos.length, 12);
});

test("resumo de dividendos conta 12 pagamentos e calcula a média (caso HGLG11)", () => {
  const r = resumoDividendos(dividendosMensais(1.1), HOJE);
  assert.equal(r.pagamentos12m, 12);
  assert.ok(Math.abs(r.total12m - 13.2) < 1e-9);
  assert.ok(Math.abs(r.media12m - 1.1) < 1e-9);
  assert.deepEqual(r.ultimo, { data: "2026-11-15", valor: 1.1 });
});

test("eventos na mesma data de pagamento são somados num pagamento só", () => {
  const r = resumoDividendos(
    [
      { data_pagamento: "2026-11-15", valor: 1 },
      { data_pagamento: "2026-11-15", valor: "0.5" },
    ],
    HOJE,
  );
  assert.equal(r.pagamentos12m, 1);
  assert.equal(r.ultimo?.valor, 1.5);
});

test("cotação isolada fora da curva é removida (mínima de R$ 70 no meio de R$ 150)", () => {
  const serie = cotacoesDiarias(() => 150);
  serie[100].valor = 70;
  const limpa = limparCotacoes(serie);
  assert.equal(limpa.length, serie.length - 1);
  assert.equal(Math.min(...limpa.map((c) => c.valor)), 150);
});

test("cotação fora da curva na primeira posição também sai", () => {
  const serie = cotacoesDiarias(() => 150);
  serie[0].valor = 70;
  assert.equal(limparCotacoes(serie)[0].valor, 150);
});

test("retorno total ignora a cotação espúria e soma dividendos (antes dava 124,79%)", () => {
  const cotacoes = cotacoesDiarias((i) => 154.6 - (i / 365) * 8.3); // de 154,60 a 146,30
  cotacoes[0].valor = 70;
  const r = retornoTotal12m(dividendosMensais(1.1), cotacoes, HOJE);
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.ok(Math.abs(r.base - 154.6 + 8.3 / 365) < 0.01, `base ${r.base}`);
  // (13,2 + 146,30 − ~154,58) / ~154,58 ≈ 3,2%
  assert.ok(r.retorno > 3 && r.retorno < 3.5, `retorno ${r.retorno}`);
});

test("retorno total não é calculado com histórico curto", () => {
  const cotacoes = cotacoesDiarias(() => 100).slice(200);
  const r = retornoTotal12m(dividendosMensais(), cotacoes, HOJE);
  assert.deepEqual(r, { ok: false, motivo: "HISTORICO_CURTO" });
});

test("retorno total não é calculado quando a cotação muda de patamar (desdobramento)", () => {
  const cotacoes = cotacoesDiarias((i) => (i < 180 ? 100 : 10));
  const r = retornoTotal12m(dividendosMensais(), cotacoes, HOJE);
  assert.deepEqual(r, { ok: false, motivo: "QUEBRA_DE_PATAMAR" });
});

test("resumo de cotações usa só 12 meses e sem pontos espúrios", () => {
  const antigas = [{ data: "2024-05-01", valor: 10 }];
  const serie = cotacoesDiarias(() => 150);
  serie[50].valor = 70;
  const r = resumoCotacoes([...antigas, ...serie], HOJE);
  assert.ok(r);
  assert.equal(r?.menor, 150);
  assert.equal(r?.maior, 150);
  assert.equal(r?.variacao, 0);
  assert.equal(cotacoes12m([...antigas, ...serie], HOJE).length, serie.length - 1);
});

test("alertas: DY acima de 25% e P/VP abaixo de 0,30 (caso CACR11)", () => {
  assert.equal(alertasDoFundo({ dy_12m: 82, pvp: 0.11 }).length, 2);
  assert.equal(alertasDoFundo({ dy_12m: "9.21", pvp: "0.89" }).length, 0);
  assert.equal(alertasDoFundo({ dy_12m: null, pvp: null }).length, 0);
  assert.equal(alertasDoFundo({ dy_12m: 12, pvp: 0 }).length, 0);
});

test("composição acima de 100% é reescalada", () => {
  const r = normalizarComposicao([
    { key: "cri_pct", value: 100 },
    { key: "cash_pct", value: 2.27 },
  ]);
  assert.ok(r.ajustada);
  assert.ok(Math.abs(r.itens.reduce((s, i) => s + i.value, 0) - 100) < 1e-9);
  assert.equal(normalizarComposicao([{ key: "a", value: 60 }, { key: "b", value: 40 }]).ajustada, false);
});
