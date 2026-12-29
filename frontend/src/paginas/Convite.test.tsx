import { screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import type { Eu } from "../api/cliente";
import { json, montar, simularApi } from "./apoio-teste";
import { Convite } from "./Convite";

afterEach(() => vi.unstubAllGlobals());

const eu: Eu = {
  pessoa: { id: 1, nome: "Ana Souza", email: "ana@x.com", nascimento: "1990-01-01" },
  ministerios: [],
};

test("/convite/:codigo sem sessão vai para /cadastro?convite=", async () => {
  simularApi(() => json(500));
  montar(<Convite />, "/convite/:codigo", "/convite/ab3k-9xq2");
  expect(await screen.findByText("local:/cadastro?convite=ab3k-9xq2")).toBeInTheDocument();
});

test("/convite/:codigo com sessão entra uma vez e vai para aguardando", async () => {
  const chamadas = simularApi(() => json(201, { id: 1 }), eu);
  montar(<Convite />, "/convite/:codigo", "/convite/ab3k-9xq2");
  expect(await screen.findByText("local:/ministerio/aguardando")).toBeInTheDocument();
  expect(chamadas).toEqual([
    { caminho: "/ministerios/entrar", metodo: "POST", corpo: { codigo: "ab3k-9xq2" } },
  ]);
});

test("/convite/:codigo com código inválido mostra o erro e oferece digitar o código", async () => {
  simularApi(() => json(404, { detail: "Código de convite não encontrado." }), eu);
  montar(<Convite />, "/convite/:codigo", "/convite/zzzz");
  expect(await screen.findByRole("alert")).toHaveTextContent("Código de convite não encontrado.");
  expect(screen.getByRole("link", { name: "Digitar o código" })).toHaveAttribute("href", "/ministerio/entrar");
});
