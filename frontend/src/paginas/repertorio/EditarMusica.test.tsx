import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Eu } from "../../api/cliente";
import { json, montar, simularApi } from "../apoio-teste";
import { EditarMusica } from "./EditarMusica";

beforeEach(() => sessionStorage.clear());
afterEach(() => vi.unstubAllGlobals());

const eu: Eu = {
  pessoa: { id: 1, nome: "Ana Souza", email: "ana@x.com", nascimento: "1990-01-01" },
  ministerios: [{ id: 7, nome: "Louvor PIBSC", papel: "lider", status: "ativo", funcoes: [] }],
};
const existente = { id: 5, titulo: "Noite de Paz", artista: null, tom_original: "E", cifra: "E\nNoite de paz" };

test("Editar uma música existente faz o PUT com o artista novo", async () => {
  const chamadas = simularApi((c) => (c.metodo === "GET" ? json(200, existente) : json(200, { ...existente, artista: "Cantor Cristão" })), eu);
  montar(<EditarMusica />, "/repertorio/:id/editar", "/repertorio/5/editar");
  const titulo = await screen.findByLabelText("Título");
  expect(titulo).toHaveValue("Noite de Paz");
  await userEvent.type(screen.getByLabelText("Artista"), "Cantor Cristão");
  await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
  expect(await screen.findByText("local:/repertorio/5")).toBeInTheDocument();
  expect(chamadas.at(-1)).toEqual({
    caminho: "/musicas/5",
    metodo: "PUT",
    corpo: { titulo: "Noite de Paz", artista: "Cantor Cristão", tom: "E", cifra: "E\nNoite de paz" },
  });
});

test("Nova música pelo texto colado faz o POST e abre a música", async () => {
  const chamadas = simularApi(() => json(201, { ...existente, id: 12 }), eu);
  montar(<EditarMusica />, "/repertorio/nova", "/repertorio/nova");
  await userEvent.type(await screen.findByLabelText("Título"), "Noite de Paz");
  await userEvent.type(screen.getByLabelText("Tom"), "E");
  await userEvent.type(screen.getByLabelText("Cifra"), "E");
  await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
  expect(await screen.findByText("local:/repertorio/12")).toBeInTheDocument();
  expect(chamadas.at(-1)?.corpo).toEqual({ titulo: "Noite de Paz", artista: null, tom: "E", cifra: "E" });
});

test("Um 409 mostra o aviso no topo e mantém o que foi digitado", async () => {
  simularApi(() => json(409, { detail: "Já existe uma música com esse título" }), eu);
  montar(<EditarMusica />, "/repertorio/nova", "/repertorio/nova");
  await userEvent.type(await screen.findByLabelText("Título"), "Noite de Paz");
  await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
  const alerta = await screen.findByRole("alert");
  expect(alerta).toHaveTextContent("Já existe uma música com esse título");
  expect(alerta.parentElement).toHaveFocus();
  expect(screen.getByLabelText("Título")).toHaveValue("Noite de Paz");
  expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled();
});

test("Um 422 mostra o texto do campo", async () => {
  simularApi(() => json(422, { detail: "Confira o tom (ex.: E, F#m, Bb)." }), eu);
  montar(<EditarMusica />, "/repertorio/nova", "/repertorio/nova");
  await userEvent.click(await screen.findByRole("button", { name: "Salvar" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Confira o tom (ex.: E, F#m, Bb).");
});

test("A prévia mostra o acorde digitado no editor", async () => {
  simularApi(() => json(200, {}), eu);
  montar(<EditarMusica />, "/repertorio/nova", "/repertorio/nova");
  await userEvent.type(await screen.findByLabelText("Tom"), "E");
  await userEvent.type(screen.getByLabelText("Cifra"), "F#m   B{enter}Noite de paz");
  expect(document.querySelector(".previa-cifra .ac")).toHaveTextContent("F#m");
});

test("Cancelar volta à lista", async () => {
  simularApi(() => json(200, {}), eu);
  montar(<EditarMusica />, "/repertorio/nova", "/repertorio/nova");
  await userEvent.click(await screen.findByRole("button", { name: "Cancelar" }));
  expect(await screen.findByText("local:/repertorio")).toBeInTheDocument();
});

test("Sem ministério ativo, Salvar mostra erro e volta a ficar habilitado", async () => {
  simularApi(() => json(200, {}), { ...eu, ministerios: [] });
  montar(<EditarMusica />, "/repertorio/nova", "/repertorio/nova");
  await userEvent.click(await screen.findByRole("button", { name: "Salvar" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Não achei o seu ministério. Entre de novo.");
  expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled();
});
