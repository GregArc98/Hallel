import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import { json, montar, simularApi } from "./apoio-teste";
import { Entrar } from "./Entrar";

afterEach(() => vi.unstubAllGlobals());

async function preencher(email = "ana@x.com", senha = "segredo123") {
  await userEvent.type(await screen.findByLabelText("E-mail"), email);
  await userEvent.type(screen.getByLabelText("Senha"), senha);
  await userEvent.click(screen.getByRole("button", { name: "Entrar" }));
}

test("Entrar mostra a mensagem da API em erro 401", async () => {
  simularApi(() => json(401, { detail: "E-mail ou senha incorretos." }));
  montar(<Entrar />, "/entrar", "/entrar");
  await preencher();
  expect(await screen.findByRole("alert")).toHaveTextContent("E-mail ou senha incorretos.");
});

test("Entrar desabilita o botão durante o envio", async () => {
  let liberar: (r: Response) => void = () => {};
  const chamadas = simularApi(() => new Promise<Response>((r) => { liberar = r; }));
  montar(<Entrar />, "/entrar", "/entrar");
  await preencher();
  expect(screen.getByRole("button", { name: "Entrar" })).toBeDisabled();
  await userEvent.click(screen.getByRole("button", { name: "Entrar" }));
  expect(chamadas).toHaveLength(1);
  liberar(json(401, { detail: "E-mail ou senha incorretos." }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Entrar" })).toBeEnabled());
});

test("Entrar com sucesso vai para / e recarrega a sessão", async () => {
  const chamadas = simularApi(() => json(200, { id: 1 }));
  montar(<Entrar />, "/entrar", "/entrar");
  await preencher();
  expect(await screen.findByText("local:/")).toBeInTheDocument();
  expect(chamadas[0]).toEqual({
    caminho: "/auth/login", metodo: "POST", corpo: { email: "ana@x.com", senha: "segredo123" },
  });
});

test("Entrar volta para o caminho de voltar", async () => {
  simularApi(() => json(200, { id: 1 }));
  montar(<Entrar />, "/entrar", "/entrar?voltar=%2Fministerio%2Fentrar");
  await preencher();
  expect(await screen.findByText("local:/ministerio/entrar")).toBeInTheDocument();
});

test.each(["//evil.com", "/\\evil.com", "https://evil.com", "evil", "/\t/evil.com", "/\n/evil.com"])(
  "Entrar ignora voltar inseguro %s",
  async (voltar) => {
    simularApi(() => json(200, { id: 1 }));
    montar(<Entrar />, "/entrar", `/entrar?voltar=${encodeURIComponent(voltar)}`);
    await preencher();
    expect(await screen.findByText("local:/")).toBeInTheDocument();
  },
);

test("Entrar tem links e autocomplete corretos", async () => {
  simularApi(() => json(200));
  montar(<Entrar />, "/entrar", "/entrar");
  expect(await screen.findByRole("link", { name: "Esqueci minha senha" })).toHaveAttribute("href", "/esqueci-senha");
  expect(screen.getByRole("link", { name: "Criar conta" })).toHaveAttribute("href", "/cadastro");
  expect(screen.getByLabelText("E-mail")).toHaveAttribute("autocomplete", "email");
  expect(screen.getByLabelText("Senha")).toHaveAttribute("autocomplete", "current-password");
});

test("Entrar vindo de um convite leva Criar conta para /cadastro?convite=", async () => {
  simularApi(() => json(200));
  montar(<Entrar />, "/entrar", `/entrar?voltar=${encodeURIComponent("/convite/ab3k-9xq2")}`);
  expect(await screen.findByRole("link", { name: "Criar conta" })).toHaveAttribute("href", "/cadastro?convite=ab3k-9xq2");
});
