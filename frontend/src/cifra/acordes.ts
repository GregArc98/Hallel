// Mesmas regras de backend/src/hallel/repertorio/tons.py e cifra.py, mais a transposição.

export const TONS_MAIORES = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
export const TONS_MENORES = ["Cm", "C#m", "Dm", "Ebm", "Em", "Fm", "F#m", "Gm", "G#m", "Am", "Bbm", "Bm"];

const TONS_COM_BEMOL = new Set(["F", "Bb", "Eb", "Ab", "Db", "Dm", "Gm", "Cm", "Fm", "Bbm", "Ebm"]);
const SUSTENIDOS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const BEMOIS = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
const NOTAS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

const TOM = /^([A-G])([#b]?)(m?)$/;
const ACORDE = /^[A-G](#|b)?(maj|min|dim|aug|sus|add|m|M|°|º|\+|-|\d|#|b|\((?:[0-9#b+\-/]|M)+\))*(\/[A-G](#|b)?)?$/;
const REPETICAO = /^(\d+[xX]|[xX]\d+)$/;
const REPETICAO_COLADA = /\d+[xX]$/;
const PARTES_ACORDE = /^([A-G][#b]?)(.*?)(?:\/([A-G][#b]?))?$/;

/** Devolve o tom na grafia oficial (maior ou menor), ou null se não for um tom. */
export function normalizarTom(t: string): string | null {
  const limpo = t.trim().replaceAll("♯", "#").replaceAll("♭", "b");
  if (!limpo) return null;
  // só a primeira letra pode ser minúscula ("f#", "ebm"); o "b" de bemol fica como está
  const achado = TOM.exec(limpo[0].toUpperCase() + limpo.slice(1));
  if (!achado) return null;
  const [, nota, alteracao, menor] = achado;
  const classe = NOTAS[nota] + (alteracao === "#" ? 1 : alteracao === "b" ? -1 : 0);
  return (menor ? TONS_MENORES : TONS_MAIORES)[(((classe % 12) + 12) % 12)];
}

export function ehAcorde(t: string): boolean {
  return ACORDE.test(t);
}

/**
 * Separa os parênteses de fora de um pedaço da linha: "(Bm" -> ["(", "Bm", ""],
 * "A#7(5+))" -> ["", "A#7(5+)", ")"]. Na frente saem "(" e ")" (o ")" cobre um ")2x" solto).
 * Atrás sai uma repetição colada ("A)2x" -> "A" e ")2x") e depois só o ")" que sobra.
 */
function nucleo(pedaco: string): [string, string, string] {
  const inicio = pedaco.length - pedaco.replace(/^[()]+/, "").length;
  const colada = REPETICAO_COLADA.exec(pedaco.slice(inicio));
  let fim = colada ? inicio + colada.index : pedaco.length;
  while (fim > inicio && pedaco[fim - 1] === ")") {
    const miolo = pedaco.slice(inicio, fim);
    if (miolo.split(")").length <= miolo.split("(").length) break;
    fim--;
  }
  return [pedaco.slice(0, inicio), pedaco.slice(inicio, fim), pedaco.slice(fim)];
}

/** Acorde, aceitando parênteses de fora como em "(Bm" ou "E/G#)". */
export function tokenTemAcorde(pedaco: string): boolean {
  return ehAcorde(nucleo(pedaco)[1]);
}

/** Parêntese solto ou marca de repetição ("2x", "x3", ")2x"). */
function ehAnotacao(pedaco: string): boolean {
  const miolo = nucleo(pedaco)[1];
  return !miolo || REPETICAO.test(miolo);
}

/** Todo pedaço é acorde ou anotação, e há pelo menos um acorde. */
export function ehLinhaDeAcordes(l: string): boolean {
  const pedacos = l.split(/\s+/).filter(Boolean);
  return pedacos.some(tokenTemAcorde) && pedacos.every((p) => tokenTemAcorde(p) || ehAnotacao(p));
}

function classe(tom: string): number {
  const normalizado = normalizarTom(tom);
  if (normalizado === null) throw new Error(`Tom inválido: ${tom}`);
  const tabela = normalizado.endsWith("m") ? TONS_MENORES : TONS_MAIORES;
  return tabela.indexOf(normalizado);
}

/** Menor caminho em semitons de um tom para outro, de -5 a +6. */
export function deslocamento(de: string, para: string): number {
  const passos = (((classe(para) - classe(de)) % 12) + 12) % 12;
  return passos > 6 ? passos - 12 : passos;
}

/** Sobe ou desce o tom em semitons, dando a volta nos 12 e mantendo o modo. */
export function transporTom(tom: string, semitons: number): string {
  const normalizado = normalizarTom(tom);
  if (normalizado === null) throw new Error(`Tom inválido: ${tom}`);
  const tabela = normalizado.endsWith("m") ? TONS_MENORES : TONS_MAIORES;
  return tabela[(((classe(normalizado) + semitons) % 12) + 12) % 12];
}

function transporNota(nota: string, semitons: number, bemol: boolean): string {
  const base = NOTAS[nota[0]] + (nota[1] === "#" ? 1 : nota[1] === "b" ? -1 : 0);
  return (bemol ? BEMOIS : SUSTENIDOS)[(((base + semitons) % 12) + 12) % 12];
}

/** Transpõe um acorde; nos tons com bemol usa bemol, nos outros, sustenido. */
export function transporAcorde(acorde: string, semitons: number, tomDestino: string): string {
  if (semitons === 0) return acorde;
  const partes = PARTES_ACORDE.exec(acorde);
  if (!partes) return acorde;
  const bemol = TONS_COM_BEMOL.has(normalizarTom(tomDestino) ?? tomDestino);
  const [, raiz, resto, baixo] = partes;
  return transporNota(raiz, semitons, bemol) + resto + (baixo ? "/" + transporNota(baixo, semitons, bemol) : "");
}

/** Transpõe o acorde de um pedaço da linha, mantendo os parênteses de fora; anotações ficam iguais. */
export function transporToken(pedaco: string, semitons: number, tomDestino: string): string {
  const [antes, miolo, depois] = nucleo(pedaco);
  return ehAcorde(miolo) ? antes + transporAcorde(miolo, semitons, tomDestino) + depois : pedaco;
}
