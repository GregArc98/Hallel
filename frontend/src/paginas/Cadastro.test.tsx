import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import { Cadastro } from "./Cadastro";
import { json, montar, simularApi } from "./apoio-teste";

afterEach(() => vi.unstubAllGlobals());

async function preencher(senha = "segredo123", repetida = senha) {
  await userEvent.type(await screen.findByLabelText("Nome e sobrenome"), "Ana Souza");
  await userEvent.type(screen.getByLabelText("E-mail"), "ana@x.com");
  await userEvent.type(screen.getByLabelText("Senha"), senha);
  await userEvent.type(screen.getByLabelText("Repetir a senha"), repetida);
  await userEvent.type(screen.getByLabelText("Data de nascimento"), "1990-05-17");
  await userEvent.click(screen.getByRole("button", { name: "Criar conta" }));
}

test("Cadastro envia nascimento como AAAA-MM-DD e vai para /", async () => {
  const chamadas = simularApi(() => json(201, { id: 1 }));
  montar(<Cadastro />, "/cadastro", "/cadastro");
  await preencher();
  expect(await screen.findByText("local:/")).toBeInTheDocument();
  expect(chamadas[0]).toEqual({
    caminho: "/auth/cadastro",
    metodo: "POST",
    corpo: { nome: "Ana Souza", email: "ana@x.com", senha: "segredo123", nascimento: "1990-05-17" },
  });
});

test("Cadastro com convite vai para /convite/CODIGO", async () => {
  simularApi(() => json(201, { id: 1 }));
  montar(<Cadastro />, "/cadastro", "/cadastro?convite=AB3K9XQ2");
  await preencher();
  expect(await screen.findByText("local:/convite/AB3K9XQ2")).toBeInTheDocument();
});

test("Cadastro recusa senha curta sem chamar a API", async () => {
  const chamadas = simularApi(() => json(201, { id: 1 }));
  montar(<Cadastro />, "/cadastro", "/cadastro");
  await preencher("curta");
  expect(await screen.findByRole("alert")).toHaveTextContent("A senha precisa ter pelo menos 8 caracteres.");
  expect(chamadas).toHaveLength(0);
});

test("Cadastro mostra o erro de e-mail repetido", async () => {
  simularApi(() => json(409, { detail: "Já existe uma conta com este e-mail." }));
  montar(<Cadastro />, "/cadastro", "/cadastro");
  await preencher();
  expect(await screen.findByRole("alert")).toHaveTextContent("Já existe uma conta com este e-mail.");
});

test("Cadastro alterna a visibilidade da senha e usa autocomplete", async () => {
  simularApi(() => json(201));
  montar(<Cadastro />, "/cadastro", "/cadastro");
  const senha = await screen.findByLabelText("Senha");
  expect(senha).toHaveAttribute("type", "password");
  expect(senha).toHaveAttribute("autocomplete", "new-password");
  expect(screen.getByLabelText("Nome e sobrenome")).toHaveAttribute("autocomplete", "name");
  expect(screen.getByLabelText("E-mail")).toHaveAttribute("autocomplete", "email");
  const botao = screen.getByRole("button", { name: "Mostrar senha" });
  expect(botao).toHaveAttribute("aria-pressed", "false");
  await userEvent.click(botao);
  expect(senha).toHaveAttribute("type", "text");
  expect(screen.getByLabelText("Repetir a senha")).toHaveAttribute("type", "text");
  expect(botao).toHaveAttribute("aria-pressed", "true");
});

test("Cadastro desabilita o botão durante o envio", async () => {
  simularApi(() => new Promise<Response>(() => {}));
  montar(<Cadastro />, "/cadastro", "/cadastro");
  await preencher();
  expect(screen.getByRole("button", { name: "Criar conta" })).toBeDisabled();
});

test("Cadastro com convite leva Já tenho conta para /entrar?voltar=/convite/CODIGO", async () => {
  simularApi(() => json(200));
  montar(<Cadastro />, "/cadastro", "/cadastro?convite=ab3k-9xq2");
  expect(await screen.findByRole("link", { name: "Já tenho conta" })).toHaveAttribute(
    "href", "/entrar?voltar=%2Fconvite%2Fab3k-9xq2",
  );
});

test("Cadastro recusa senhas diferentes sem chamar a API", async () => {
  const chamadas = simularApi(() => json(201, { id: 1 }));
  montar(<Cadastro />, "/cadastro", "/cadastro");
  await preencher("segredo123", "segredo124");
  expect(await screen.findByRole("alert")).toHaveTextContent("As senhas não são iguais.");
  expect(chamadas).toHaveLength(0);
});

test("Repetir a senha também usa new-password", async () => {
  simularApi(() => json(201));
  montar(<Cadastro />, "/cadastro", "/cadastro");
  expect(await screen.findByLabelText("Repetir a senha")).toHaveAttribute("autocomplete", "new-password");
});
