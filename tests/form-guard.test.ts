// Testes da validação dos formulários públicos. Rodar com: npm test
import { test } from "node:test";
import assert from "node:assert/strict";

import { LIMITES_FORM, pareceRobo, validarContato, validarFeedback } from "../src/lib/form-guard.ts";

const agora = 1_800_000_000_000;

test("pareceRobo: campo escondido preenchido", () => {
  assert.equal(pareceRobo({ site: "http://spam", inicio: agora - 10_000 }, agora), true);
});

test("pareceRobo: envio rápido demais ou sem início", () => {
  assert.equal(pareceRobo({ site: "", inicio: agora - 1000 }, agora), true);
  assert.equal(pareceRobo({ site: "" }, agora), true);
  assert.equal(pareceRobo({ site: "", inicio: "abc" }, agora), true);
});

test("pareceRobo: pessoa normal", () => {
  assert.equal(pareceRobo({ site: "", inicio: String(agora - 15_000) }, agora), false);
});

test("validarContato: aceita e normaliza", () => {
  const r = validarContato({ nome: "  Ana ", email: " Ana@Email.COM ", assunto: "Dúvida", mensagem: "Olá, tudo bem?" });
  assert.deepEqual(r, {
    ok: true,
    dados: { nome: "Ana", email: "ana@email.com", assunto: "Dúvida", mensagem: "Olá, tudo bem?" },
  });
});

test("validarContato: exige e-mail válido e assunto", () => {
  assert.equal(validarContato({ email: "", assunto: "x", mensagem: "mensagem ok" }).ok, false);
  assert.equal(validarContato({ email: "ana@", assunto: "x", mensagem: "mensagem ok" }).ok, false);
  assert.equal(validarContato({ email: "ana@email.com", assunto: "", mensagem: "mensagem ok" }).ok, false);
});

test("validarContato: limites de tamanho", () => {
  const longa = "a".repeat(LIMITES_FORM.mensagemMax + 1);
  assert.equal(validarContato({ email: "ana@email.com", assunto: "x", mensagem: longa }).ok, false);
  assert.equal(validarContato({ email: "ana@email.com", assunto: "x", mensagem: "oi" }).ok, false);
  assert.equal(
    validarContato({ nome: "n".repeat(LIMITES_FORM.nomeMax + 1), email: "ana@email.com", assunto: "x", mensagem: "mensagem ok" }).ok,
    false,
  );
});

test("validarFeedback: nome e e-mail opcionais, tipo da lista", () => {
  const r = validarFeedback({ nome: "", email: "", tipo: "Dúvida", mensagem: "Como calcula o DY?" });
  assert.deepEqual(r, { ok: true, dados: { nome: null, email: null, tipo: "Dúvida", mensagem: "Como calcula o DY?" } });
  assert.equal(validarFeedback({ tipo: "Qualquer coisa", mensagem: "Como calcula o DY?" }).ok, false);
  assert.equal(validarFeedback({ email: "invalido", tipo: "Dúvida", mensagem: "Como calcula o DY?" }).ok, false);
});
