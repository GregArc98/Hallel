// Gera ícones provisórios (quadrado azul com um "H" claro). Ícones definitivos virão depois.
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";

const FUNDO = [0x3f, 0x4f, 0xa3];
const LETRA = [0xfa, 0xf8, 0xf4];

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function bloco(tipo, dados) {
  const t = Buffer.from(tipo);
  const len = Buffer.alloc(4); len.writeUInt32BE(dados.length);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, dados])));
  return Buffer.concat([len, t, dados, crc]);
}
function png(tam) {
  const linhas = [];
  const esq = [0.3, 0.4], dir = [0.6, 0.7], topo = 0.28, base = 0.72, meio = [0.46, 0.54];
  for (let y = 0; y < tam; y++) {
    const linha = Buffer.alloc(1 + tam * 3);
    for (let x = 0; x < tam; x++) {
      const fx = x / tam, fy = y / tam;
      const dentroV = fy >= topo && fy <= base;
      const haste = dentroV && ((fx >= esq[0] && fx <= esq[1]) || (fx >= dir[0] && fx <= dir[1]));
      const travessa = fx >= esq[0] && fx <= dir[1] && fy >= meio[0] && fy <= meio[1];
      const cor = haste || travessa ? LETRA : FUNDO;
      linha.set(cor, 1 + x * 3);
    }
    linhas.push(linha);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(tam, 0); ihdr.writeUInt32BE(tam, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloco("IHDR", ihdr),
    bloco("IDAT", deflateSync(Buffer.concat(linhas))),
    bloco("IEND", Buffer.alloc(0)),
  ]);
}
mkdirSync("public", { recursive: true });
for (const t of [192, 512]) writeFileSync(`public/icone-${t}.png`, png(t));
