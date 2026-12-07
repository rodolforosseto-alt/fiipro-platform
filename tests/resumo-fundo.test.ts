// Testes do resumo em linguagem simples e das notas dos indicadores. Rodar com: npm test
import { test } from "node:test";
import assert from "node:assert/strict";

import { frasesDoResumo } from "../src/lib/resumo-fundo.ts";
import { notaDoIndicador } from "../src/lib/glossario.ts";

const div12 = { total12m: 13.2, pagamentos12m: 12, media12m: 1.1 };

test("resumo completo de fundo de tijolo", () => {
  const frases = frasesDoResumo(
    {
      ticker: "HGLG11",
      segmento: "Logística",
      cotacao: 160,
      pvp: 0.95,
      imoveis_qtd: 37,
      percentual_locado: 97.6,
      numero_cotistas: 450000,
    },
    div12,
  );
  assert.equal(frases[0], "HGLG11 é um fundo do segmento Logística, com 37 imóveis e 97,6% da área alugada.");
  assert.match(frases[1], /pagou R\$ 13,20 por cota em 12 pagamentos \(média de R\$ 1,10 por pagamento\)/);
  assert.match(frases[1], /equivale a 8,25% ao ano\.$/);
  assert.match(frases[2], /cerca de 146 cotas/);
  assert.equal(frases[3], "A cota está sendo negociada cerca de 5% abaixo do valor patrimonial.");
  assert.equal(frases[4], "Tem 450.000 cotistas.");
});

test("sem dados opcionais, não inventa frases", () => {
  const frases = frasesDoResumo({ ticker: "XPTO11" }, { total12m: 0, pagamentos12m: 0, media12m: 0 });
  assert.deepEqual(frases, [
    "XPTO11 é um fundo imobiliário.",
    "Não encontramos dividendos pagos nos últimos 12 meses.",
  ]);
});

test("usa a vacância quando não há percentual locado; P/VP perto de 1 e com ágio", () => {
  const a = frasesDoResumo({ ticker: "AAAA11", segmento: "Shoppings", imoveis_qtd: 1, vacancia_pct: 10, pvp: 1.01 }, div12);
  assert.equal(a[0], "AAAA11 é um fundo do segmento Shoppings, com 1 imóvel e 90,0% da área alugada.");
  assert.ok(a.includes("A cota está sendo negociada praticamente pelo valor patrimonial (P/VP perto de 1)."));
  const b = frasesDoResumo({ ticker: "BBBB11", pvp: 1.15 }, div12);
  assert.ok(b.includes("A cota está sendo negociada cerca de 15% acima do valor patrimonial."));
});

test("número mágico só com pagamentos regulares", () => {
  const frases = frasesDoResumo({ ticker: "CCCC11", cotacao: 100 }, { total12m: 3, pagamentos12m: 3, media12m: 1 });
  assert.ok(!frases.some((f) => f.includes("número mágico")));
});

test("notas dos indicadores", () => {
  assert.equal(notaDoIndicador("dy_12m", 12), null);
  assert.equal(notaDoIndicador("dy_12m", 18)?.nivel, "atencao");
  assert.equal(notaDoIndicador("pvp", 0.7)?.nivel, "atencao");
  assert.equal(notaDoIndicador("pvp", 1.3)?.nivel, "info");
  assert.equal(notaDoIndicador("pvp", 1), null);
  assert.equal(notaDoIndicador("vacancia", null), null);
  assert.deepEqual(notaDoIndicador("vacancia", "20"), notaDoIndicador("vacancia", 20));
});
