import { ehLinhaDeAcordes } from "./acordes";

export type Bloco =
  | { tipo: "secao"; nome: string; acordes: string[] }
  | { tipo: "acordes"; acordes: string[] }
  | { tipo: "par"; linhaAcordes: string; letra: string }
  | { tipo: "letra"; texto: string }
  | { tipo: "vazio" };

export type Segmento = { acorde: string | null; texto: string };

const SECAO = /^\[(.+?)\]\s*(.*)$/;

/** Lê a cifra no formato do Word (acordes na linha de cima) e a divide em blocos. */
export function blocos(texto: string): Bloco[] {
  const linhas = texto.split("\n").map((l) => l.trimEnd());
  const saida: Bloco[] = [];
  for (let i = 0; i < linhas.length; i++) {
    const linha = linhas[i];
    const secao = SECAO.exec(linha);
    if (secao) {
      const resto = secao[2].trim();
      if (resto && ehLinhaDeAcordes(resto)) {
        saida.push({ tipo: "secao", nome: secao[1], acordes: resto.split(/\s+/) });
      } else {
        saida.push({ tipo: "secao", nome: secao[1], acordes: [] });
        if (resto) saida.push({ tipo: "letra", texto: resto });
      }
    } else if (!linha.trim()) {
      saida.push({ tipo: "vazio" });
    } else if (ehLinhaDeAcordes(linha)) {
      const prox = linhas[i + 1] ?? "";
      if (prox.trim() && !ehLinhaDeAcordes(prox) && !SECAO.test(prox)) {
        saida.push({ tipo: "par", linhaAcordes: linha, letra: prox });
        i++;
      } else {
        saida.push({ tipo: "acordes", acordes: linha.trim().split(/\s+/) });
      }
    } else {
      saida.push({ tipo: "letra", texto: linha });
    }
  }
  return saida;
}

/** Agrupa um par acordes/letra em palavras que não se partem, com o acorde na coluna certa. */
export function gruposDoPar(linhaAcordes: string, letra: string): Segmento[][] {
  const posicoes = new Map<number, string>();
  for (const m of linhaAcordes.matchAll(/\S+/g)) posicoes.set(m.index, m[0]);
  const ultima = posicoes.size ? Math.max(...posicoes.keys()) + 1 : 0;
  const chars = letra.padEnd(Math.max(letra.length, ultima));

  const grupos: Segmento[][] = [];
  let grupo: Segmento[] = [];
  let seg: Segmento | null = null;
  const fechaSeg = () => {
    if (seg) grupo.push(seg);
    seg = null;
  };
  const fechaGrupo = () => {
    fechaSeg();
    if (grupo.length) grupos.push(grupo);
    grupo = [];
  };

  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    const acorde = posicoes.get(i) ?? null;
    if (c === " ") {
      fechaGrupo();
      if (acorde) grupos.push([{ acorde, texto: " " }]);
      continue;
    }
    if (acorde || seg === null) {
      fechaSeg();
      seg = { acorde, texto: "" };
    }
    (seg as Segmento).texto += c;
  }
  fechaGrupo();
  return grupos;
}

/** Só a letra, agrupada por seção; as seções sem letra não aparecem. */
export function estrofes(texto: string): { secao: string | null; linhas: string[] }[] {
  const saida: { secao: string | null; linhas: string[] }[] = [];
  let secao: string | null = null; // some depois da primeira estrofe, para o título sair uma vez só
  let atual: string[] = [];
  const fecha = () => {
    if (atual.length) {
      saida.push({ secao, linhas: atual });
      secao = null;
    }
    atual = [];
  };
  for (const b of blocos(texto)) {
    if (b.tipo === "secao") {
      fecha();
      secao = b.nome;
    } else if (b.tipo === "par") {
      atual.push(b.letra.trim());
    } else if (b.tipo === "letra") {
      atual.push(b.texto.trim());
    } else if (b.tipo === "vazio") {
      fecha();
    }
  }
  fecha();
  return saida;
}
