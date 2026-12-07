// Mantém o botão "Copiar prompt para IA" IDÊNTICO ao arquivo PROMPT-TEXTOS-v2.md.
// O .md é a fonte: edite ele e rode  npm run prompt:sync  (gera o AI_PROMPT em lib/newsletter/paste.js).
// O teste (npm test) falha se os dois divergirem.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const md = readFileSync(join(root, "PROMPT-TEXTOS-v2.md"), "utf8");
const file = join(root, "lib/newsletter/paste.js");
const src = readFileSync(file, "utf8");
const re = /export const AI_PROMPT = ".*";\n/;
if (!re.test(src)) { console.error("AI_PROMPT não encontrado em paste.js"); process.exit(1); }
writeFileSync(file, src.replace(re, () => `export const AI_PROMPT = ${JSON.stringify(md)};\n`));
console.log("AI_PROMPT atualizado a partir de PROMPT-TEXTOS-v2.md");
