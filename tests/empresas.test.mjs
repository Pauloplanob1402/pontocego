// Prateleira de empresas: 27 histórias em storytelling, identidade amarrada.
// Rodar: node tests/empresas.test.mjs
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const fonte = readFileSync(join(root, "lib/empresas.js"), "utf8");
const EMPRESAS = JSON.parse(fonte.slice(fonte.indexOf("= [") + 2, fonte.lastIndexOf("];") + 1));

assert.equal(EMPRESAS.length, 27, "prateleira precisa ter 27 histórias");
assert.equal(new Set(EMPRESAS.map((e) => e.id)).size, 27, "slug duplicado");
assert.equal(new Set(EMPRESAS.map((e) => e.titulo)).size, 27, "título duplicado");

for (const e of EMPRESAS) {
  assert.match(e.id, /^[a-z0-9-]+$/, `${e.id}: slug inválido`);
  assert.equal(e.selo, "História pública, com fonte", `${e.id}: selo`);
  assert.ok(e.empresa && e.cidade && e.titulo.includes(":"), `${e.id}: identidade`);
  assert.ok(e.paragrafos.length >= 8, `${e.id}: história curta demais`);
  assert.equal(new Set(e.paragrafos).size, e.paragrafos.length, `${e.id}: parágrafo repetido`);
  assert.ok(e.resumo && e.resumo.length > 20, `${e.id}: prévia precisa de gancho próprio`);
  assert.ok(e.soEmpresa && e.soEmpresa.length > 30, `${e.id}: falta o que só a empresa pode contar`);
  assert.ok(e.compartilhar && e.compartilhar.includes("?"), `${e.id}: compartilhar precisa de pergunta`);
  assert.match(e.fonte.url, /^https:\/\//, `${e.id}: fonte sem link seguro`);
  assert.ok(e.fonte.nome.length > 3, `${e.id}: fonte sem nome`);
  assert.ok(!JSON.stringify(e).includes("Gancho de e-mail"), `${e.id}: gancho interno vazou`);
}

const prateleira = readFileSync(join(root, "pages/empresas.js"), "utf8");
assert.ok(prateleira.includes("e.paragrafos.slice(0, 2)"), "prateleira não pode voltar a ser parede de texto");
assert.ok(!prateleira.includes("e.paragrafos.map"), "prateleira não pode repetir a história inteira");
const detalhe = readFileSync(join(root, "pages/empresas/[id].js"), "utf8");
assert.ok(detalhe.includes("e.soEmpresa"), "página da empresa precisa mostrar a peça que falta");
assert.ok(detalhe.includes("description={e.resumo"), "prévia precisa ser da própria empresa");
assert.ok(detalhe.includes('path={"/empresas/" + e.id}'), "og:url precisa ser da própria empresa");

console.log(`  ok  empresas: 27 histórias, slugs, fontes, prévia e compartilhamento amarrados`);
