import { screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import type { Eu } from "../api/cliente";
import { json, montar, simularApi } from "./apoio-teste";
import { Inicio } from "./Inicio";

afterEach(() => vi.unstubAllGlobals());

const pessoa = { id: 1, nome: "Ana Souza", email: "ana@x.com", nascimento: "1990-01-01" };
const comoMembro: Eu = { pessoa, ministerios: [{ id: 7, nome: "Louvor", papel: "membro", status: "ativo", funcoes: [] }] };
const comoLider: Eu = { pessoa, ministerios: [{ id: 7, nome: "Louvor", papel: "lider", status: "ativo", funcoes: [] }] };

test("Inicio cumprimenta pelo primeiro nome e mostra o cartão vazio da próxima escala", async () => {
  const chamadas = simularApi(() => json(500), comoMembro);
  montar(<Inicio />, "/", "/");
  expect(await screen.findByRole("heading", { level: 1, name: "Olá, Ana" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Sua próxima escala" })).toBeInTheDocument();
  expect(screen.getByText("Suas próximas escalas aparecem aqui em breve.")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: /Esperando aprovação/ })).not.toBeInTheDocument();
  expect(chamadas).toHaveLength(0);
});

test("Líder com pendentes vê o cartão Esperando aprovação, que leva a Membros", async () => {
  simularApi((c) => {
    expect(c.caminho).toBe("/ministerios/7/membros?status=pendente");
    return json(200, [{ id: 1 }, { id: 2 }]);
  }, comoLider);
  montar(<Inicio />, "/", "/");
  const cartao = await screen.findByRole("link", { name: /Esperando aprovação/ });
  expect(cartao).toHaveAttribute("href", "/lider/membros");
  expect(within(cartao).getByText("2")).toBeInTheDocument();
  expect(within(cartao).getByText("2 pessoas pediram para entrar")).toBeInTheDocument();
});

test("Com um pendente, o texto fica no singular", async () => {
  simularApi(() => json(200, [{ id: 1 }]), comoLider);
  montar(<Inicio />, "/", "/");
  expect(await screen.findByText("1 pessoa pediu para entrar")).toBeInTheDocument();
});

test("Líder sem pendentes não vê o cartão", async () => {
  const chamadas = simularApi(() => json(200, []), comoLider);
  montar(<Inicio />, "/", "/");
  await screen.findByRole("heading", { level: 1, name: "Olá, Ana" });
  await vi.waitFor(() => expect(chamadas).toHaveLength(1));
  expect(screen.queryByRole("link", { name: /Esperando aprovação/ })).not.toBeInTheDocument();
});
