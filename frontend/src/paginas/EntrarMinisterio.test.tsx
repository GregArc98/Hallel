import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import type { Eu } from "../api/cliente";
import { json, montar, simularApi } from "./apoio-teste";
import { EntrarMinisterio } from "./EntrarMinisterio";

afterEach(() => vi.unstubAllGlobals());

const eu: Eu = {
  pessoa: { id: 1, nome: "Ana Souza", email: "ana@x.com", nascimento: "1990-01-01" },
  ministerios: [],
};

test("EntrarMinisterio envia o código como digitado e vai para aguardando", async () => {
  const chamadas = simularApi(() => json(201, { id: 1 }), eu);
  montar(<EntrarMinisterio />, "/ministerio/entrar", "/ministerio/entrar");
  await userEvent.type(await screen.findByLabelText("Código de convite"), "ab3k-9xq2");
  await userEvent.click(screen.getByRole("button", { name: "Entrar no ministério" }));
  expect(await screen.findByText("local:/ministerio/aguardando")).toBeInTheDocument();
  expect(chamadas[0]).toEqual({
    caminho: "/ministerios/entrar", metodo: "POST", corpo: { codigo: "ab3k-9xq2" },
  });
});

test("EntrarMinisterio mostra a mensagem da API para código inválido", async () => {
  simularApi(() => json(404, { detail: "Código de convite não encontrado." }), eu);
  montar(<EntrarMinisterio />, "/ministerio/entrar", "/ministerio/entrar");
  await userEvent.type(await screen.findByLabelText("Código de convite"), "zzzz");
  await userEvent.click(screen.getByRole("button", { name: "Entrar no ministério" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Código de convite não encontrado.");
});

test("Entrar no ministério tem Sair", async () => {
  const chamadas = simularApi(() => json(204), eu);
  montar(<EntrarMinisterio />, "/ministerio/entrar", "/ministerio/entrar");
  await userEvent.click(await screen.findByRole("button", { name: "Sair" }));
  expect(await screen.findByText("local:/entrar")).toBeInTheDocument();
  expect(chamadas).toEqual([{ caminho: "/auth/sair", metodo: "POST", corpo: undefined }]);
});
