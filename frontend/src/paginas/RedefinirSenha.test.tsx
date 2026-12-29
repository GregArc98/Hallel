import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import { RedefinirSenha } from "./RedefinirSenha";
import { json, montar, simularApi } from "./apoio-teste";

afterEach(() => vi.unstubAllGlobals());

async function preencher(nova: string, repetir: string) {
  await userEvent.type(await screen.findByLabelText("Nova senha"), nova);
  await userEvent.type(screen.getByLabelText("Repetir a senha"), repetir);
  await userEvent.click(screen.getByRole("button", { name: "Salvar nova senha" }));
}

test("Redefinir bloqueia senhas diferentes sem chamar a API", async () => {
  const chamadas = simularApi(() => json(204));
  montar(<RedefinirSenha />, "/redefinir-senha", "/redefinir-senha?token=abc");
  await preencher("segredo123", "segredo124");
  expect(await screen.findByRole("alert")).toHaveTextContent("As senhas não são iguais.");
  expect(chamadas).toHaveLength(0);
});

test("Redefinir recusa senha curta sem chamar a API", async () => {
  const chamadas = simularApi(() => json(204));
  montar(<RedefinirSenha />, "/redefinir-senha", "/redefinir-senha?token=abc");
  await preencher("curta", "curta");
  expect(await screen.findByRole("alert")).toHaveTextContent("A senha precisa ter pelo menos 8 caracteres.");
  expect(chamadas).toHaveLength(0);
});

test("Redefinir mostra sucesso e botão Entrar", async () => {
  const chamadas = simularApi(() => json(204));
  montar(<RedefinirSenha />, "/redefinir-senha", "/redefinir-senha?token=abc");
  await preencher("segredo123", "segredo123");
  expect(await screen.findByText("Senha alterada. Entre com a nova senha.")).toBeInTheDocument();
  expect(chamadas[0]).toEqual({
    caminho: "/auth/redefinir-senha", metodo: "POST", corpo: { token: "abc", senha: "segredo123" },
  });
  await userEvent.click(screen.getByRole("button", { name: "Entrar" }));
  expect(await screen.findByText("local:/entrar")).toBeInTheDocument();
});

test("Redefinir mostra erro de link usado", async () => {
  simularApi(() => json(400, { detail: "Este link já foi usado ou expirou. Peça um novo." }));
  montar(<RedefinirSenha />, "/redefinir-senha", "/redefinir-senha?token=abc");
  await preencher("segredo123", "segredo123");
  expect(await screen.findByRole("alert")).toHaveTextContent("Este link já foi usado ou expirou. Peça um novo.");
});

test("Redefinir sem token mostra link inválido e não renderiza o formulário", async () => {
  simularApi(() => json(204));
  montar(<RedefinirSenha />, "/redefinir-senha", "/redefinir-senha");
  expect(await screen.findByText("Link inválido. Peça um novo link.")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /novo link/i })).toHaveAttribute("href", "/esqueci-senha");
  expect(screen.queryByLabelText("Nova senha")).not.toBeInTheDocument();
});

test("Redefinir alterna a visibilidade e usa new-password", async () => {
  simularApi(() => json(204));
  montar(<RedefinirSenha />, "/redefinir-senha", "/redefinir-senha?token=abc");
  const nova = await screen.findByLabelText("Nova senha");
  expect(nova).toHaveAttribute("autocomplete", "new-password");
  expect(screen.getByLabelText("Repetir a senha")).toHaveAttribute("autocomplete", "new-password");
  await userEvent.click(screen.getByRole("button", { name: "Mostrar senha" }));
  expect(nova).toHaveAttribute("type", "text");
  expect(screen.getByLabelText("Repetir a senha")).toHaveAttribute("type", "text");
});

test("Redefinir desabilita o botão durante o envio", async () => {
  simularApi(() => new Promise<Response>(() => {}));
  montar(<RedefinirSenha />, "/redefinir-senha", "/redefinir-senha?token=abc");
  await preencher("segredo123", "segredo123");
  expect(screen.getByRole("button", { name: "Salvar nova senha" })).toBeDisabled();
});

test("Mostrar senha fica dentro do campo Nova senha, não solto entre os campos", async () => {
  montar(<RedefinirSenha />, "/redefinir-senha", "/redefinir-senha?token=abc");
  const campo = (await screen.findByLabelText("Nova senha")).closest(".campo")!;
  expect(within(campo as HTMLElement).getByRole("button", { name: "Mostrar senha" })).toBeInTheDocument();
});
