import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { Dialogo } from "./Dialogo";
import { Folha } from "./Folha";
import { MenuAcoes } from "./MenuAcoes";

test("MenuAcoes abre, executa o item e fecha", async () => {
  const editar = vi.fn();
  render(<MenuAcoes rotulo="Ações de Caio" itens={[{ texto: "Editar funções", icone: "edit", aoEscolher: editar }]} />);
  const botao = screen.getByRole("button", { name: "Ações de Caio" });
  expect(botao).toHaveAttribute("aria-haspopup", "menu");
  expect(botao).toHaveAttribute("aria-expanded", "false");
  await userEvent.click(botao);
  expect(botao).toHaveAttribute("aria-expanded", "true");
  await userEvent.click(screen.getByRole("menuitem", { name: "Editar funções" }));
  expect(editar).toHaveBeenCalledOnce();
  expect(screen.queryByRole("menu")).not.toBeInTheDocument();
});

test("Escape fecha o menu e devolve o foco ao ⋮", async () => {
  render(<MenuAcoes rotulo="Ações de Caio" itens={[{ texto: "Editar funções", icone: "edit", aoEscolher: vi.fn() }]} />);
  const botao = screen.getByRole("button", { name: "Ações de Caio" });
  await userEvent.click(botao);
  expect(screen.getByRole("menuitem", { name: "Editar funções" })).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  expect(botao).toHaveFocus();
});

test("Clicar fora fecha o menu", async () => {
  render(<><p>fora</p><MenuAcoes rotulo="Ações" itens={[{ texto: "Editar", icone: "edit", aoEscolher: vi.fn() }]} /></>);
  await userEvent.click(screen.getByRole("button", { name: "Ações" }));
  await userEvent.click(screen.getByText("fora"));
  expect(screen.queryByRole("menu")).not.toBeInTheDocument();
});

test("Item perigoso vem depois de um divisor e tem a classe de perigo", async () => {
  render(<MenuAcoes rotulo="Ações" itens={[
    { texto: "Editar", icone: "edit", aoEscolher: vi.fn() },
    { texto: "Remover", icone: "person_remove", perigo: true, aoEscolher: vi.fn() },
  ]} />);
  await userEvent.click(screen.getByRole("button", { name: "Ações" }));
  const remover = screen.getByRole("menuitem", { name: "Remover" });
  expect(remover).toHaveClass("item-menu--perigo");
  expect(screen.getByRole("separator")).toBeInTheDocument();
});

test("Dialogo começa no Cancelar e o confirmar fica desativado enquanto ocupado", () => {
  render(<Dialogo titulo="Remover Caio?" texto="t" confirmar="Remover" aoConfirmar={vi.fn()} aoCancelar={vi.fn()} ocupado />);
  expect(screen.getByRole("alertdialog", { name: "Remover Caio?" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Cancelar" })).toHaveFocus();
  expect(screen.getByRole("button", { name: "Remover" })).toBeDisabled();
});

test("Dialogo chama confirmar e cancelar; Escape cancela", async () => {
  const confirmar = vi.fn();
  const cancelar = vi.fn();
  render(<Dialogo titulo="Recusar Bruno?" texto="t" confirmar="Recusar" aoConfirmar={confirmar} aoCancelar={cancelar} />);
  await userEvent.click(screen.getByRole("button", { name: "Recusar" }));
  expect(confirmar).toHaveBeenCalledOnce();
  await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  await userEvent.keyboard("{Escape}");
  expect(cancelar).toHaveBeenCalledTimes(2);
});

test("Folha fecha com Escape e com toque no véu", async () => {
  const fechar = vi.fn();
  render(<Folha titulo="Funções de Caio" aoFechar={fechar}><button>dentro</button></Folha>);
  expect(screen.getByRole("dialog", { name: "Funções de Caio" })).toBeInTheDocument();
  await userEvent.keyboard("{Escape}");
  await userEvent.click(screen.getByTestId("veu-folha"));
  expect(fechar).toHaveBeenCalledTimes(2);
});

test("Folha põe o foco no primeiro controle", () => {
  render(<Folha titulo="t" aoFechar={vi.fn()}><button>primeiro</button><button>segundo</button></Folha>);
  expect(screen.getByRole("button", { name: "primeiro" })).toHaveFocus();
});

function AbreFolha() {
  const [aberta, setAberta] = useState(false);
  return (<>
    <button onClick={() => setAberta(true)}>abrir</button>
    {aberta && <Folha titulo="f" aoFechar={() => setAberta(false)}><button>dentro</button></Folha>}
  </>);
}

function AbreDialogo() {
  const [aberto, setAberto] = useState(false);
  return (<>
    <button onClick={() => setAberto(true)}>abrir</button>
    {aberto && <Dialogo titulo="d" texto="t" confirmar="Ok" aoConfirmar={() => setAberto(false)} aoCancelar={() => setAberto(false)} />}
  </>);
}

test("Folha devolve o foco a quem a abriu ao fechar", async () => {
  render(<AbreFolha />);
  const abrir = screen.getByRole("button", { name: "abrir" });
  await userEvent.click(abrir);
  expect(screen.getByRole("button", { name: "dentro" })).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  expect(abrir).toHaveFocus();
});

test("Dialogo devolve o foco a quem o abriu ao cancelar", async () => {
  render(<AbreDialogo />);
  const abrir = screen.getByRole("button", { name: "abrir" });
  await userEvent.click(abrir);
  await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  expect(abrir).toHaveFocus();
});

test("Escolher um item do ⋮ põe o foco de volta no ⋮ antes da ação", async () => {
  let focadoNaAcao: Element | null = null;
  render(<MenuAcoes rotulo="Ações" itens={[{ texto: "Editar", icone: "edit", aoEscolher: () => { focadoNaAcao = document.activeElement; } }]} />);
  const botao = screen.getByRole("button", { name: "Ações" });
  await userEvent.click(botao);
  await userEvent.click(screen.getByRole("menuitem", { name: "Editar" }));
  expect(focadoNaAcao).toBe(botao);
});
