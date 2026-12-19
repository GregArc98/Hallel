import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { Marca } from "./Marca";

test("Marca se apresenta ao leitor de tela como Hallel", () => {
  render(<Marca />);
  expect(screen.getByRole("img", { name: "Hallel" })).toBeInTheDocument();
});

test("Marca desenha as quatro barras, a última em vermelho", () => {
  const { container } = render(<Marca />);
  const barras = container.querySelectorAll(".marca__barra");
  expect(barras).toHaveLength(4);
  expect(barras[3]).toHaveClass("marca__barra--tom");
});
