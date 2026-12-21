import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CAPAS, CAPA_ATUAL } from "../lib/personalidade.js";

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

const capaSvg = readFileSync(new URL("../public/capa-personalidade-do-mes-v3.svg", import.meta.url), "utf8");
assert.match(capaSvg, /^<svg /, "capa é asset público estático");
assert.ok(capaSvg.length < 80000, "asset da capa é leve");
assert.doesNotMatch(capaSvg, /gente-que-faz/, "sem rodapé antigo no asset");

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


const css = readFileSync(new URL("../styles/globals.css", import.meta.url), "utf8");
assert.match(css, /Correção v3/, "correção v3 do menu presente");
assert.match(css, /\.sectionbar \.nav\{flex-wrap:wrap!important;overflow:visible!important/, "menu em duas linhas, sem corte");
assert.match(pagina, /<figure className="personalidade-capa">/, "capa em figure");
assert.match(pagina, /<figcaption className="personalidade-credito">\{capa\.fotoCredito\}/, "crédito DOM abaixo da capa");
assert.match(pagina, /personalidade-arquivo-fig/, "arquivo com crédito abaixo da miniatura");
assert.equal(CAPA_ATUAL.capa, "/capa-personalidade-do-mes-v3.svg", "asset estático v3");
assert.equal(CAPA_ATUAL.capaOg, "/og.png", "OG leve");
assert.match(gente, /gente-capa-credito/, "crédito junto ao card");
assert.doesNotMatch(pagina + gente, /capaLuciano|api\/capa/, "sem base64/API da capa");

console.log("personalidade: capa dez/2026, Luciano primeiro, crédito, fontes e menus ok");
