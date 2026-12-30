import { describe, expect, it } from "vitest";
import { blocos, estrofes, gruposDoPar } from "./blocos";

const FELICIDADE =
  "[Intro] E  D/E  E  D/E\n" +
  "E  D/E  E  D/E  A/E\n" +
  "\n" +
  "[Estrofe 1]\n" +
  "       E\n" +
  "No serviço do meu Rei eu sou feliz\n" +
  "     F#m    B           E    B7\n" +
  "Satisfeito, abençoado";

describe("blocos", () => {
  it("acorde no meio da palavra abre segmento", () => {
    expect(gruposDoPar("     F#m", "Satisfeito, abençoado")[0]).toEqual([
      { acorde: null, texto: "Satis" },
      { acorde: "F#m", texto: "feito," },
    ]);
  });
  it("acorde depois do fim da letra vira grupo próprio", () => {
    const g = gruposDoPar("     E", "Fim");
    expect(g.at(-1)).toEqual([{ acorde: "E", texto: " " }]);
  });
  it("blocos da Felicidade", () => {
    expect(blocos(FELICIDADE).map((b) => b.tipo)).toEqual(["secao", "acordes", "vazio", "secao", "par", "par"]);
    expect(blocos(FELICIDADE)[0]).toEqual({ tipo: "secao", nome: "Intro", acordes: ["E", "D/E", "E", "D/E"] });
  });
  it("par e acordes da Felicidade têm o conteúdo certo", () => {
    const b = blocos(FELICIDADE);
    expect(b[1]).toEqual({ tipo: "acordes", acordes: ["E", "D/E", "E", "D/E", "A/E"] });
    expect(b[4]).toEqual({ tipo: "par", linhaAcordes: "       E", letra: "No serviço do meu Rei eu sou feliz" });
  });
  it("texto depois da seção que não é acorde vira letra", () => {
    expect(blocos("[Coro] Todos juntos")).toEqual([
      { tipo: "secao", nome: "Coro", acordes: [] },
      { tipo: "letra", texto: "Todos juntos" },
    ]);
  });
  it("uma seção com duas estrofes tem o título só na primeira", () => {
    const texto = "[Verso]\nE\nLinha um\n\nA\nLinha dois";
    expect(estrofes(texto)).toEqual([
      { secao: "Verso", linhas: ["Linha um"] },
      { secao: null, linhas: ["Linha dois"] },
    ]);
  });

  it("estrofes pulam a Intro", () => {
    expect(estrofes(FELICIDADE)[0].secao).toBe("Estrofe 1");
    expect(estrofes(FELICIDADE)[0].linhas).toEqual(["No serviço do meu Rei eu sou feliz", "Satisfeito, abençoado"]);
  });
  it("seção com anotação guarda os pedaços em ordem", () => {
    expect(blocos("[Intro] A D A7M F#m7 Bm7 E A  2X")[0]).toEqual({
      tipo: "secao",
      nome: "Intro",
      acordes: ["A", "D", "A7M", "F#m7", "Bm7", "E", "A", "2X"],
    });
    expect(blocos("[Intro] ( E  A  C#m  B )2x")[0]).toEqual({
      tipo: "secao",
      nome: "Intro",
      acordes: ["(", "E", "A", "C#m", "B", ")2x"],
    });
  });
  it("[Refrão] 2x: o 2x vira letra depois da seção", () => {
    expect(blocos("[Refrão] 2x")).toEqual([
      { tipo: "secao", nome: "Refrão", acordes: [] },
      { tipo: "letra", texto: "2x" },
    ]);
  });
  it("linha com anotações sobre a letra vira par", () => {
    expect(blocos("( E  A )2x\nGlória a Deus")).toEqual([
      { tipo: "par", linhaAcordes: "( E  A )2x", letra: "Glória a Deus" },
    ]);
    expect(blocos("Cm  Bb5  Gm 3x\n")[0]).toEqual({ tipo: "acordes", acordes: ["Cm", "Bb5", "Gm", "3x"] });
  });
});
