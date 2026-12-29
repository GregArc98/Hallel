import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { Campo } from "./Campo";

test("Campo com ícone continua ligado ao rótulo e desenha o ícone à esquerda", () => {
  const { container } = render(<Campo rotulo="E-mail" icone="mail" />);
  const entrada = screen.getByLabelText("E-mail");
  expect(entrada).toHaveAttribute("placeholder", " ");
  expect(container.querySelector(".campo__icone svg")).not.toBeNull();
});

test("Campo sem ícone não desenha a caixa do ícone", () => {
  const { container } = render(<Campo rotulo="Nome" />);
  expect(container.querySelector(".campo__icone")).toBeNull();
});
