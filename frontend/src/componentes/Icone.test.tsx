import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { Icone } from "./Icone";

test("Icone desenha o SVG do Material Symbols, escondido do leitor de tela", () => {
  const { container } = render(<Icone nome="check" />);
  const svg = container.querySelector("svg")!;
  expect(svg).toHaveAttribute("aria-hidden", "true");
  expect(svg).toHaveAttribute("width", "24");
  expect(svg.querySelector("path")).not.toBeNull();
});

test("Icone aceita outro tamanho", () => {
  const { container } = render(<Icone nome="menu" tamanho={20} />);
  expect(container.querySelector("svg")).toHaveAttribute("height", "20");
});
