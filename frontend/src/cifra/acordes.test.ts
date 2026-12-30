import { describe, expect, it } from "vitest";
import { deslocamento, ehAcorde, ehLinhaDeAcordes, normalizarTom, transporAcorde, transporTom } from "./acordes";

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
    expect(transporAcorde("B#", 1, "C#")).toBe("C#");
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
});
