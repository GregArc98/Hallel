import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import { EsqueciSenha } from "./EsqueciSenha";
import { json, montar, simularApi } from "./apoio-teste";

afterEach(() => vi.unstubAllGlobals());

const CONFIRMACAO =
  "Se existir uma conta com esse e-mail, enviamos um link para criar uma nova senha. Confira também a caixa de spam.";

test.each(["ana@x.com", "outra@pessoa.com"])("Esqueci senha mostra a mesma confirmação para %s", async (email) => {
  const chamadas = simularApi(() => json(202, { ok: true }));
  montar(<EsqueciSenha />, "/esqueci-senha", "/esqueci-senha");
  await userEvent.type(await screen.findByLabelText("E-mail"), email);
  await userEvent.click(screen.getByRole("button", { name: "Enviar link" }));
  expect(await screen.findByText(CONFIRMACAO)).toBeInTheDocument();
  expect(chamadas[0]).toEqual({ caminho: "/auth/esqueci-senha", metodo: "POST", corpo: { email } });
});

test("Esqueci senha mostra erro da API (429)", async () => {
  simularApi(() => json(429, { detail: "Muitas tentativas. Tente de novo em 15 minutos." }));
  montar(<EsqueciSenha />, "/esqueci-senha", "/esqueci-senha");
  await userEvent.type(await screen.findByLabelText("E-mail"), "ana@x.com");
  await userEvent.click(screen.getByRole("button", { name: "Enviar link" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Muitas tentativas. Tente de novo em 15 minutos.");
});

test("Esqueci senha desabilita o botão durante o envio", async () => {
  simularApi(() => new Promise<Response>(() => {}));
  montar(<EsqueciSenha />, "/esqueci-senha", "/esqueci-senha");
  await userEvent.type(await screen.findByLabelText("E-mail"), "ana@x.com");
  await userEvent.click(screen.getByRole("button", { name: "Enviar link" }));
  expect(screen.getByRole("button", { name: "Enviar link" })).toBeDisabled();
});

test("Recuperar senha tem o caminho de volta para entrar", async () => {
  simularApi(() => json(202));
  montar(<EsqueciSenha />, "/esqueci-senha", "/esqueci-senha");
  expect(await screen.findByRole("link", { name: "Voltar para entrar" })).toHaveAttribute("href", "/entrar");
});
