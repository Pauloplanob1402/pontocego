import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CAPAS, CAPA_ATUAL } from "../lib/personalidade.js";
import { CAPA_LUCIANO_JPEG_BASE64, CAPA_LUCIANO_WEBP_BASE64 } from "../lib/capaLuciano.js";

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

const webp = Buffer.from(CAPA_LUCIANO_WEBP_BASE64, "base64");
assert.equal(webp.subarray(0, 4).toString(), "RIFF", "capa WebP RIFF");
assert.equal(webp.subarray(8, 12).toString(), "WEBP", "capa é WebP");
assert.ok(webp.length < jpeg.length, "WebP menor que JPEG");
const capaLib = readFileSync(new URL("../lib/capaLuciano.js", import.meta.url), "utf8");
assert.match(capaLib, /ptcego\.com\.br\/personalidade-do-mes/, "rodapé da arte aponta para a aba");
assert.doesNotMatch(capaLib, /ptcego\.com\.br\/gente-que-faz/, "rodapé antigo fora da arte");
assert.match(gente, /gente-capa-credito/, "crédito junto ao card em /gente-que-faz");
assert.match(gente, /CAPA_ATUAL\.fotoCredito/, "crédito da foto no card do Luciano");
const css = readFileSync(new URL("../styles/globals.css", import.meta.url), "utf8");
assert.match(css, /Correção v3/, "correção v3 do menu presente");
assert.match(css, /\.sectionbar \.nav\{flex-wrap:wrap!important;overflow:visible!important/, "menu em duas linhas, sem corte nem rolagem escondida");
assert.match(pagina, /<figure className="personalidade-capa">/, "capa em figure");
assert.match(pagina, /<figcaption className="personalidade-credito">\{capa\.fotoCredito\}/, "crédito DOM abaixo da capa");
assert.match(pagina, /personalidade-arquivo-fig/, "arquivo com crédito abaixo da miniatura");
assert.equal(CAPA_ATUAL.capa, "/api/capa-personalidade-do-mes-v3", "URL nova v3 fura cache antigo");
const rotaV3 = readFileSync(new URL("../pages/api/capa-personalidade-do-mes-v3.js", import.meta.url), "utf8");
assert.match(rotaV3, /X-Capa-Versao.*v3-2026-12-21/, "rota v3 identificável em produção");
assert.match(rotaV3, /createHash\("sha256"\)/, "ETag por hash da imagem");

console.log("personalidade: capa dez/2026, Luciano primeiro, crédito, fontes e menus ok");
