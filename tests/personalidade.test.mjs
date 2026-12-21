import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CAPAS, CAPA_ATUAL } from "../lib/personalidade.js";
import { CAPA_LUCIANO_JPEG_BASE64 } from "../lib/capaLuciano.js";

assert.equal(CAPAS.length, 1, "arquivo honesto: só a capa publicada");
assert.equal(CAPA_ATUAL.nome, "Luciano Hang");
assert.equal(CAPA_ATUAL.mes, "Dezembro de 2026");
assert.match(CAPA_ATUAL.selo, /SINAL DETECTADO/);
assert.match(CAPA_ATUAL.selo, /SEM MARCAÇÃO/);
assert.match(CAPA_ATUAL.fotoCredito, /Anderson Riedel\/PR/);
assert.match(CAPA_ATUAL.fotoCredito, /CC BY 2\.0/);
assert.equal(new Set(CAPA_ATUAL.paragrafos).size, CAPA_ATUAL.paragrafos.length, "nenhum parágrafo repetido");
assert.ok(CAPA_ATUAL.fontes.length >= 4);
for (const fonte of CAPA_ATUAL.fontes) assert.match(fonte.url, /^https:\/\//);

const jpeg = Buffer.from(CAPA_LUCIANO_JPEG_BASE64, "base64");
assert.equal(jpeg[0], 0xff);
assert.equal(jpeg[1], 0xd8, "capa é JPEG");
assert.ok(jpeg.length > 50000, "capa tem tamanho real");

const pagina = readFileSync(new URL("../pages/personalidade-do-mes.js", import.meta.url), "utf8");
assert.match(pagina, /Personalidade do Ano/);
assert.match(pagina, /waUrl\(textoWhatsApp\)/);
assert.match(pagina, /shareUrl\(url\)/);
assert.match(pagina, /ogImage/);
assert.doesNotMatch(pagina, /@[a-z0-9_.]*hang/i, "sem marcação do Luciano");

const gente = readFileSync(new URL("../pages/gente-que-faz.js", import.meta.url), "utf8");
assert.ok(gente.indexOf("Luciano Hang") < gente.indexOf("Tiago Pavinatto"), "Luciano antes do Tiago");
assert.match(gente, /href="\/personalidade-do-mes"/);

const layout = readFileSync(new URL("../components/SiteLayout.js", import.meta.url), "utf8");
assert.ok((layout.match(/\/personalidade-do-mes/g) || []).length >= 4, "letreiro, desktop, mobile e rodapé");

console.log("personalidade: capa dez/2026, Luciano primeiro, crédito, fontes e menus ok");
