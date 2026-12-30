/// <reference types="node" />
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  deslocamento,
  ehAcorde,
  ehLinhaDeAcordes,
  normalizarTom,
  tokenTemAcorde,
  transporAcorde,
  transporToken,
  transporTom,
} from "./acordes";

// o mesmo arquivo é lido pelo pytest (backend/tests/repertorio/test_cifra.py)
const PARIDADE = JSON.parse(
  readFileSync(resolve(process.cwd(), "../backend/tests/repertorio/acordes_paridade.json"), "utf-8"),
) as { acordes: string[]; nao_acordes: string[]; linhas_de_acordes: string[]; nao_linhas: string[] };

const REAIS = "E D/E A/E F#m B B7 C#m B/A E/G# E7/D A A#".split(" ");

describe("acordes", () => {
  it("transpõe o exemplo-ouro para F", () => {
    expect(REAIS.map((a) => transporAcorde(a, 1, "F")).join(" ")).toBe("F Eb/F Bb/F Gm C C7 Dm C/Bb F/A F7/Eb Bb B");
  });
  it("em tom com sustenido usa sustenido", () => {
    expect(transporAcorde("A", 1, "B")).toBe("A#");
    expect(transporAcorde("E", 0, "E")).toBe("E");
  });
  it("transpõe E#, Fb e B# pela altura real", () => {
    expect(transporAcorde("E#", 1, "F#")).toBe("F#");
    expect(transporAcorde("Fb", 1, "F")).toBe("F");
    expect(transporAcorde("B#", 1, "D")).toBe("C#");
  });
  it("transporTom dá a volta e mantém o modo", () => {
    expect(transporTom("E", 1)).toBe("F");
    expect(transporTom("E", -5)).toBe("B");
    expect(transporTom("B", 1)).toBe("C");
    expect(transporTom("Em", 6)).toBe("Bbm");
  });
  it("deslocamento", () => {
    expect(deslocamento("E", "B")).toBe(-5);
    expect(deslocamento("E", "Bb")).toBe(6);
    expect(deslocamento("E", "A")).toBe(5);
  });
  it("normaliza como a API", () => {
    expect(normalizarTom("a#")).toBe("Bb");
    expect(normalizarTom("gb")).toBe("F#");
    expect(normalizarTom("D#m")).toBe("Ebm");
    expect(normalizarTom("F♯")).toBe("F#");
    expect(normalizarTom("B♭")).toBe("Bb");
    expect(normalizarTom("H")).toBeNull();
    expect(normalizarTom("")).toBeNull();
  });
  it("reconhece acordes e linhas de acordes", () => {
    expect(REAIS.every(ehAcorde)).toBe(true);
    expect(["No", "serviço", "H", "Rei"].some(ehAcorde)).toBe(false);
    expect(ehLinhaDeAcordes("       E  D/E   A/E")).toBe(true);
    expect(ehLinhaDeAcordes("No serviço do meu Rei")).toBe(false);
    expect(ehLinhaDeAcordes("   ")).toBe(false);
  });
  it("concorda com o Python no arquivo de paridade", () => {
    expect(PARIDADE.acordes.filter((a) => !ehAcorde(a))).toEqual([]);
    expect(PARIDADE.nao_acordes.filter(ehAcorde)).toEqual([]);
    expect(PARIDADE.linhas_de_acordes.filter((l) => !ehLinhaDeAcordes(l))).toEqual([]);
    expect(PARIDADE.nao_linhas.filter(ehLinhaDeAcordes)).toEqual([]);
  });
  it("marcas de repetição são anotações", () => {
    expect(ehLinhaDeAcordes("E  A  x2")).toBe(true);
    expect(ehLinhaDeAcordes("(E  A )2X")).toBe(true);
    expect(ehLinhaDeAcordes("x2  (2x)")).toBe(false);
  });
  it("transpõe só a raiz e o baixo; o meio fica igual", () => {
    expect(transporAcorde("C#7(9-)", 1, "D")).toBe("D7(9-)");
    expect(transporAcorde("F#m7b5", 1, "G")).toBe("Gm7b5");
    expect(transporAcorde("B7(4/9)", 1, "C")).toBe("C7(4/9)");
    expect(transporAcorde("Bb5/F", 2, "C")).toBe("C5/G");
    expect(transporAcorde("E7M/G#", 1, "F")).toBe("F7M/A");
  });
  it("transporToken mantém os parênteses de fora e não mexe nas anotações", () => {
    expect(transporToken("(Bm", 1, "C")).toBe("(Cm");
    expect(transporToken("E/G#)", 1, "F")).toBe("F/A)");
    expect(transporToken("A#7(5+))", 1, "B")).toBe("B7(5+))");
    expect(transporToken("2x", 1, "F")).toBe("2x");
    expect(transporToken(")2x", 1, "F")).toBe(")2x");
    expect(transporToken("(", 1, "F")).toBe("(");
  });
  it("tokenTemAcorde separa acordes de anotações", () => {
    expect(["(Bm", "E/G#)", "C#7(9-)", "A"].every(tokenTemAcorde)).toBe(true);
    expect(["(", ")", "2x", ")2x", "X3"].some(tokenTemAcorde)).toBe(false);
  });
});
