import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import type { Eu } from "../api/cliente";
import { AguardandoAprovacao } from "./AguardandoAprovacao";
import { json, montar, simularApi } from "./apoio-teste";

afterEach(() => vi.unstubAllGlobals());

const pessoa = { id: 1, nome: "Ana Souza", email: "ana@x.com", nascimento: "1990-01-01" };
const pendente: Eu = { pessoa, ministerios: [{ id: 1, nome: "Louvor", papel: "membro", status: "pendente", funcoes: [] }] };

test("Aguardando mostra a mensagem e Atualizar recarrega a sessão", async () => {
  let atual: Eu = pendente;
  simularApi(() => json(500), () => atual);
  montar(<AguardandoAprovacao />, "/ministerio/aguardando", "/ministerio/aguardando");
  expect(
    await screen.findByText("Pedido enviado. Assim que o líder aprovar, você terá acesso ao ministério."),
  ).toBeInTheDocument();
  atual = { pessoa, ministerios: [{ ...pendente.ministerios[0], status: "ativo" }] };
  await userEvent.click(screen.getByRole("button", { name: "Atualizar" }));
  expect(await screen.findByText("local:/")).toBeInTheDocument();
});

test("Aguardando tem botão Sair que encerra a sessão e vai para /entrar", async () => {
  const chamadas = simularApi(() => json(204), pendente);
  montar(<AguardandoAprovacao />, "/ministerio/aguardando", "/ministerio/aguardando");
  await userEvent.click(await screen.findByRole("button", { name: "Sair" }));
  expect(await screen.findByText("local:/entrar")).toBeInTheDocument();
  expect(chamadas).toEqual([{ caminho: "/auth/sair", metodo: "POST", corpo: undefined }]);
});
