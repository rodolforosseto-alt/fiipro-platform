// Consistência do glossário. Rodar com: npm test
import { test } from "node:test";
import assert from "node:assert/strict";

import { CATEGORIAS, SLUG_INDICADOR, termosDoGlossario } from "../src/lib/glossario-termos.ts";

const termos = termosDoGlossario();
const slugs = new Set(termos.map((t) => t.slug));

test("slugs únicos e no formato de âncora", () => {
  assert.equal(slugs.size, termos.length);
  for (const s of slugs) assert.match(s, /^[a-z0-9]+(-[a-z0-9]+)*$/, s);
});

test("todo indicador do 'O que é isso?' tem termo no glossário", () => {
  for (const slug of Object.values(SLUG_INDICADOR)) assert.ok(slugs.has(slug), slug);
});

test("'Veja também' aponta para termos existentes", () => {
  for (const t of termos) for (const v of t.veja ?? []) assert.ok(slugs.has(v), `${t.slug} -> ${v}`);
});

test("categorias válidas, todas com termos, e textos preenchidos", () => {
  const ids = new Set(CATEGORIAS.map((c) => c.id));
  for (const t of termos) {
    assert.ok(ids.has(t.categoria), t.slug);
    assert.ok(t.oQueE.length > 20, t.slug);
  }
  for (const c of CATEGORIAS) assert.ok(termos.some((t) => t.categoria === c.id), c.id);
});

test("slugs não colidem com as âncoras das categorias", () => {
  for (const c of CATEGORIAS) assert.ok(!slugs.has(c.id), c.id);
});
