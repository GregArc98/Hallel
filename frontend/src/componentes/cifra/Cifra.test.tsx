import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { Cifra } from "./Cifra";

test("Um par vira .pal sem quebra interna, com o acorde por cima do seu trecho", () => {
  const { container } = render(<Cifra texto={"E   A\nGlória a Deus"} semitons={0} tomDestino="E" />);
  const pals = container.querySelectorAll(".verso > .pal");
  expect(pals).toHaveLength(3); // Glória, a, Deus
  const segs = pals[0].querySelectorAll(".seg");
  expect(segs).toHaveLength(2);
  expect(segs[0].querySelector(".ac")).toHaveTextContent("E");
  expect(segs[0].querySelector(".tx")).toHaveTextContent("Glór");
  expect(segs[1].querySelector(".ac")).toHaveTextContent("A");
  expect(segs[1].querySelector(".tx")).toHaveTextContent("ia");
  expect(pals[1].querySelector(".ac")?.textContent?.trim()).toBe("");
});

test("Os acordes são transpostos e as seções com acordes mostram a linha deles", () => {
  const { container } = render(<Cifra texto={"[Intro] E A\n\nE\nGlória"} semitons={1} tomDestino="F" />);
  expect(container.querySelector(".secao-cifra")).toHaveTextContent("Intro");
  expect([...container.querySelectorAll(".so-acordes .ac")].map((e) => e.textContent)).toEqual(["F", "Bb"]);
  expect(container.querySelector(".verso .ac")).toHaveTextContent("F");
});

test("Anotações saem sem transpor e com a classe de anotação; acordes entre parênteses são transpostos", () => {
  const { container } = render(
    <Cifra texto={"[Intro] (Bm  E/G#) 2x\n\n( Bm  F#m ) 2x\n\nE/B   (B A#7(5+))\nGlória a Deus"} semitons={1} tomDestino="C" />,
  );
  const linhas = [...container.querySelectorAll(".so-acordes")];
  expect([...linhas[0].querySelectorAll(".ac")].map((e) => e.textContent)).toEqual(["(Cm", "F/A)", "2x"]);
  expect([...linhas[0].querySelectorAll(".ac--anotacao")].map((e) => e.textContent)).toEqual(["2x"]);
  expect([...linhas[1].querySelectorAll(".ac")].map((e) => e.textContent)).toEqual(["(", "Cm", "Gm", ")", "2x"]);
  expect([...linhas[1].querySelectorAll(".ac--anotacao")].map((e) => e.textContent)).toEqual(["(", ")", "2x"]);
  const doPar = [...container.querySelectorAll(".verso .ac")].map((e) => e.textContent?.trim()).filter(Boolean);
  expect(doPar).toEqual(["F/C", "(C", "B7(5+))"]);
});

test("Anotação num par fica com a classe de anotação", () => {
  const { container } = render(<Cifra texto={"E  2x\nGlória"} semitons={2} tomDestino="F#" />);
  expect(container.querySelector(".verso .ac--anotacao")).toHaveTextContent("2x");
  expect(container.querySelector(".verso .ac")).toHaveTextContent("F#");
});
