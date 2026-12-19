import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { Botao } from "./Botao";

test("Botao aplica a variante e desenha o ícone antes do texto", () => {
  render(<Botao variante="perigo" icone="close">Recusar</Botao>);
  const b = screen.getByRole("button", { name: "Recusar" });
  expect(b).toHaveClass("botao", "botao--perigo");
  expect(b.firstElementChild?.tagName.toLowerCase()).toBe("svg");
});

test("Botao sem variante é o preenchido, sem ícone", () => {
  render(<Botao>Entrar</Botao>);
  const b = screen.getByRole("button", { name: "Entrar" });
  expect(b).toHaveClass("botao");
  expect(b).not.toHaveClass("botao--contorno");
  expect(b.querySelector("svg")).toBeNull();
});
