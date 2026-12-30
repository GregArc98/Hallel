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
