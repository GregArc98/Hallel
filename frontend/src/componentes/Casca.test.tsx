import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import type { Eu } from "../api/cliente";
import { json, montar, simularApi } from "../paginas/apoio-teste";
import { Casca } from "./Casca";

afterEach(() => vi.unstubAllGlobals());

const pessoa = { id: 1, nome: "Ana Souza", email: "ana@x.com", nascimento: "1990-01-01" };
const comoMembro: Eu = { pessoa, ministerios: [{ id: 7, nome: "Louvor PIBSC", papel: "membro", status: "ativo", funcoes: [] }] };
const comoLider: Eu = { pessoa, ministerios: [{ id: 7, nome: "Louvor PIBSC", papel: "lider", status: "ativo", funcoes: [] }] };

test("Casca mostra o título e o nome do ministério", async () => {
  simularApi(() => json(204), comoMembro);
  montar(<Casca titulo="Olá, Ana">conteúdo</Casca>, "/", "/");
  expect(await screen.findByRole("heading", { level: 1, name: "Olá, Ana" })).toBeInTheDocument();
  expect(screen.getByText("Louvor PIBSC")).toBeInTheDocument();
  expect(screen.getByText("conteúdo")).toBeInTheDocument();
});

test("≡ abre o menu com nome e e-mail; Escape fecha e devolve o foco", async () => {
  simularApi(() => json(204), comoMembro);
  montar(<Casca titulo="Olá, Ana">conteúdo</Casca>, "/", "/");
  const abrir = await screen.findByRole("button", { name: "Abrir menu" });
  await userEvent.click(abrir);
  const menu = screen.getByRole("dialog", { name: "Menu" });
  expect(within(menu).getByText("Ana Souza")).toBeInTheDocument();
  expect(within(menu).getByText("ana@x.com")).toBeInTheDocument();
  await userEvent.keyboard("{Escape}");
  expect(screen.queryByRole("dialog", { name: "Menu" })).not.toBeInTheDocument();
  expect(abrir).toHaveFocus();
});

test("Tocar fora do menu fecha", async () => {
  simularApi(() => json(204), comoMembro);
  montar(<Casca titulo="t">x</Casca>, "/", "/");
  await userEvent.click(await screen.findByRole("button", { name: "Abrir menu" }));
  await userEvent.click(screen.getByTestId("veu-menu"));
  expect(screen.queryByRole("dialog", { name: "Menu" })).not.toBeInTheDocument();
});

test("Sair no menu encerra a sessão e vai para /entrar", async () => {
  const chamadas = simularApi(() => json(204), comoMembro);
  montar(<Casca titulo="t">x</Casca>, "/", "/");
  await userEvent.click(await screen.findByRole("button", { name: "Abrir menu" }));
  await userEvent.click(within(screen.getByRole("dialog", { name: "Menu" })).getByRole("button", { name: "Sair" }));
  expect(await screen.findByText("local:/entrar")).toBeInTheDocument();
  expect(chamadas).toEqual([{ caminho: "/auth/sair", metodo: "POST", corpo: undefined }]);
});

test("Líder vê as abas Início e Ministério, com a atual marcada", async () => {
  simularApi(() => json(204), comoLider);
  montar(<Casca titulo="t">x</Casca>, "/", "/");
  const nav = await screen.findByRole("navigation", { name: "Navegação principal" });
  expect(within(nav).getByRole("link", { name: "Início" })).toHaveAttribute("aria-current", "page");
  expect(within(nav).getByRole("link", { name: "Ministério" })).toHaveAttribute("href", "/lider/membros");
});

test("Membro não vê barra de abas (só há um destino)", async () => {
  simularApi(() => json(204), comoMembro);
  montar(<Casca titulo="t">x</Casca>, "/", "/");
  await screen.findByRole("button", { name: "Abrir menu" });
  expect(screen.queryByRole("navigation", { name: "Navegação principal" })).not.toBeInTheDocument();
});
