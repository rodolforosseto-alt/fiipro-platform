// Testes do resumo de usuários do admin. Rodar com: npm test
import { test } from "node:test";
import assert from "node:assert/strict";

import { mascararEmail, resumirUsuarios } from "../src/lib/admin-usuarios.ts";

const agora = Date.parse("2026-12-09T15:00:00Z"); // quarta-feira
const dia = 86_400_000;
const iso = (ms: number) => new Date(ms).toISOString();

test("mascararEmail", () => {
  assert.equal(mascararEmail("rodolfo@yahoo.com.br"), "ro*****@yahoo.com.br");
  assert.equal(mascararEmail("a@b.com"), "a***@b.com");
  assert.equal(mascararEmail(null), "(sem e-mail)");
});

test("contagens, rankings e semanas", () => {
  const usuarios = [
    { id: "u1", email: "um@x.com", created_at: iso(agora - 2 * dia), last_sign_in_at: iso(agora - dia) },
    { id: "u2", email: "dois@x.com", created_at: iso(agora - 20 * dia), last_sign_in_at: iso(agora - 3 * dia) },
    { id: "u3", email: "tres@x.com", created_at: iso(agora - 100 * dia), last_sign_in_at: iso(agora - 50 * dia) },
  ];
  const favoritos = [
    { user_id: "u1", ticker: "HGLG11" },
    { user_id: "u2", ticker: "HGLG11" },
    { user_id: "u2", ticker: "MXRF11" },
  ];
  const carteira = [{ user_id: "u1", ticker: "MXRF11" }];

  const r = resumirUsuarios(usuarios, favoritos, carteira, agora);
  assert.equal(r.total, 3);
  assert.equal(r.novos7d, 1);
  assert.equal(r.novos30d, 2);
  assert.equal(r.ativos7d, 2);
  assert.equal(r.comFavoritos, 2);
  assert.equal(r.comCarteira, 1);
  assert.deepEqual(r.maisFavoritados, [
    { ticker: "HGLG11", usuarios: 2 },
    { ticker: "MXRF11", usuarios: 1 },
  ]);
  assert.deepEqual(r.maisNaCarteira, [{ ticker: "MXRF11", usuarios: 1 }]);
  assert.equal(r.porSemana.length, 8);
  assert.equal(r.porSemana.at(-1)?.semana, "2026-12-07");
  assert.equal(r.porSemana.at(-1)?.cadastros, 1);
  assert.equal(r.porSemana.reduce((s, x) => s + x.cadastros, 0), 2); // u3 fica fora das 8 semanas
  assert.equal(r.ultimos[0].email, "um***@x.com");
});

test("vazio", () => {
  const r = resumirUsuarios([], [], [], agora);
  assert.equal(r.total, 0);
  assert.deepEqual(r.maisFavoritados, []);
});
