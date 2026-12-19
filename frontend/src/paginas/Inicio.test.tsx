import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import type { Eu } from "../api/cliente";
import { json, montar, simularApi } from "./apoio-teste";
import { Inicio } from "./Inicio";

afterEach(() => vi.unstubAllGlobals());

const pessoa = { id: 1, nome: "Ana Souza", email: "ana@x.com", nascimento: "1990-01-01" };
const comoMembro: Eu = { pessoa, ministerios: [{ id: 7, nome: "Louvor", papel: "membro", status: "ativo", funcoes: [] }] };
const comoLider: Eu = { pessoa, ministerios: [{ id: 7, nome: "Louvor", papel: "lider", status: "ativo", funcoes: [] }] };

test("Inicio cumprimenta pelo primeiro nome e mostra o cartão; membro não vê Membros", async () => {
  const chamadas = simularApi(() => json(500), comoMembro);
  montar(<Inicio />, "/", "/");
  expect(await screen.findByRole("heading", { name: "Olá, Ana" })).toBeInTheDocument();
  expect(screen.getByText("Suas próximas escalas aparecem aqui em breve.")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: /Membros/ })).not.toBeInTheDocument();
  expect(chamadas).toHaveLength(0);
});

test("Inicio do líder mostra Membros com o contador de pendentes", async () => {
  simularApi((c) => {
    expect(c.caminho).toBe("/ministerios/7/membros?status=pendente");
    return json(200, [{ id: 1 }, { id: 2 }]);
  }, comoLider);
  montar(<Inicio />, "/", "/");
  const link = await screen.findByRole("link", { name: /Membros/ });
  expect(link).toHaveAttribute("href", "/lider/membros");
  expect(await screen.findByText("2 pendentes")).toBeInTheDocument();
});

test("Sair encerra a sessão e vai para /entrar", async () => {
  const chamadas = simularApi(() => json(204), comoMembro);
  montar(<Inicio />, "/", "/");
  await userEvent.click(await screen.findByRole("button", { name: "Sair" }));
  expect(await screen.findByText("local:/entrar")).toBeInTheDocument();
  expect(chamadas).toEqual([{ caminho: "/auth/sair", metodo: "POST", corpo: undefined }]);
});
