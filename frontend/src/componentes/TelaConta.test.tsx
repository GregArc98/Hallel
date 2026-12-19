import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, test } from "vitest";
import { TelaConta } from "./TelaConta";

const montar = (no: React.ReactNode) => render(<MemoryRouter>{no}</MemoryRouter>);

test("Com a marca, a tela mostra o logotipo e guarda o título só para o leitor de tela", () => {
  montar(<TelaConta titulo="Entrar" comMarca>x</TelaConta>);
  expect(screen.getByRole("img", { name: "Hallel" })).toBeInTheDocument();
  const titulo = screen.getByRole("heading", { level: 1, name: "Entrar" });
  expect(titulo).toHaveClass("so-leitor");
  expect(screen.getByRole("main")).toHaveClass("tela-conta__painel");
  expect(document.querySelector(".tela-conta__ondas")).toHaveAttribute("aria-hidden", "true");
});

test("Sem a marca, o título aparece na barra com a seta de voltar", () => {
  montar(<TelaConta titulo="Criar conta" voltar="/entrar">x</TelaConta>);
  expect(screen.getByRole("heading", { level: 1, name: "Criar conta" })).not.toHaveClass("so-leitor");
  expect(screen.getByRole("link", { name: "Voltar" })).toHaveAttribute("href", "/entrar");
  expect(screen.queryByRole("img", { name: "Hallel" })).not.toBeInTheDocument();
  expect(screen.getByRole("main")).toHaveClass("tela-conta__painel");
  expect(document.querySelector(".tela-conta__ondas")).toHaveAttribute("aria-hidden", "true");
});

test("Com ícone, o conteúdo vem num cartão com o ícone em cima", () => {
  const { container } = montar(<TelaConta titulo="Recuperar senha" voltar="/entrar" icone="lock_reset">x</TelaConta>);
  expect(container.querySelector(".tela-conta__painel .tela-conta__selo svg")).not.toBeNull();
});
