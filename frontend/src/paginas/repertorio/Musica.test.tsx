import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Eu } from "../../api/cliente";
import type { Musica as DadosMusica } from "../../api/repertorio";
import { json, montar, simularApi } from "../apoio-teste";
import { Musica } from "./Musica";

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

const pessoa = { id: 1, nome: "Ana Souza", email: "ana@x.com", nascimento: "1990-01-01" };
const como = (papel: "lider" | "membro"): Eu => ({
  pessoa,
  ministerios: [{ id: 7, nome: "Louvor PIBSC", papel, status: "ativo", funcoes: [] }],
});
const musica: DadosMusica = {
  id: 5,
  titulo: "Felicidade no Serviço",
  artista: "Cantor Cristão",
  tom_original: "E",
  cifra: "[Intro] E D/E\n\n[Verso]\nE       A\nGlória a Deus nos céus",
};

function abrir(papel: "lider" | "membro" = "membro", resposta = () => json(200, musica)) {
  simularApi(resposta, como(papel));
  montar(<Musica />, "/repertorio/:id", "/repertorio/5");
}
const tom = () => screen.getByText("Tom").parentElement!;

test("Abrir a música mostra Tom E e o primeiro acorde", async () => {
  abrir();
  expect(await screen.findByRole("heading", { name: "Felicidade no Serviço" })).toBeInTheDocument();
  expect(tom()).toHaveTextContent("Tom E");
  expect(document.querySelector(".verso .ac")).toHaveTextContent("E");
  expect(screen.getByText("Tom original. Mudar aqui vale só para você.")).toBeInTheDocument();
});

test("Meio tom acima mostra Tom F, o acorde Eb/F e o tom original; Voltar ao original desfaz", async () => {
  abrir();
  await screen.findByText("Glória");
  await userEvent.click(screen.getByRole("button", { name: "Meio tom acima" }));
  expect(tom()).toHaveTextContent("Tom F");
  expect(screen.getByText("Eb/F")).toBeInTheDocument();
  expect(screen.getByText("Original em E")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Voltar ao original" }));
  expect(tom()).toHaveTextContent("Tom E");
  expect(screen.queryByText("Original em E")).not.toBeInTheDocument();
});

test("Meio tom abaixo dá a volta no tom", async () => {
  abrir();
  await screen.findByText("Glória");
  await userEvent.click(screen.getByRole("button", { name: "Meio tom abaixo" }));
  expect(tom()).toHaveTextContent("Tom Eb");
});

test("Na aba Letra os acordes e a seção sem letra somem, e o controle de tom fica", async () => {
  abrir();
  await screen.findByText("Glória");
  await userEvent.click(screen.getByRole("button", { name: "Letra" }));
  expect(screen.getByText("Glória a Deus nos céus")).toBeInTheDocument();
  expect(document.querySelector(".ac")).toBeNull();
  expect(screen.queryByText("Intro")).not.toBeInTheDocument();
  expect(screen.getByText("Verso")).toBeInTheDocument();
  expect(tom()).toHaveTextContent("Tom E");
  expect(screen.getByText("Tom original. Na letra, o − e + mudam o áudio.")).toBeInTheDocument();
  expect(localStorage.getItem("hallel:aba-musica")).toBe("letra");
});

test("A aba escolhida da última vez é a que abre", async () => {
  localStorage.setItem("hallel:aba-musica", "letra");
  abrir();
  await screen.findByText("Glória a Deus nos céus");
  expect(screen.getByRole("button", { name: "Letra" })).toHaveAttribute("aria-pressed", "true");
});

test("O líder vê o ⋮ com as ações; o membro não vê", async () => {
  abrir("lider");
  await screen.findByText("Glória");
  await userEvent.click(screen.getByRole("button", { name: "Mais ações" }));
  const menu = screen.getByRole("menu");
  expect(within(menu).getByRole("menuitem", { name: "Editar cifra" })).toBeInTheDocument();
  expect(within(menu).getByRole("menuitem", { name: "Excluir música" })).toBeInTheDocument();
});

test("O membro não vê o ⋮", async () => {
  abrir("membro");
  await screen.findByText("Glória");
  expect(screen.queryByRole("button", { name: "Mais ações" })).not.toBeInTheDocument();
});

test("Uma música inexistente mostra o erro da API", async () => {
  abrir("membro", () => json(404, { detail: "Música não encontrada." }));
  expect(await screen.findByText("Música não encontrada.")).toBeInTheDocument();
});

test("Enquanto carrega, mostra Carregando…", async () => {
  abrir("membro", () => new Promise<Response>(() => {}) as unknown as Response);
  expect(await screen.findByRole("status")).toHaveTextContent("Carregando…");
});

test("Um id que não é número mostra o erro sem chamar a API", async () => {
  const chamadas = simularApi(() => json(200, musica), como("membro"));
  montar(<Musica />, "/repertorio/:id", "/repertorio/abc");
  expect(await screen.findByText("Música não encontrada.")).toBeInTheDocument();
  expect(chamadas).toEqual([]);
});

test("Editar cifra leva ao editor da música", async () => {
  abrir("lider");
  await screen.findByText("Glória");
  await userEvent.click(screen.getByRole("button", { name: "Mais ações" }));
  await userEvent.click(screen.getByRole("menuitem", { name: "Editar cifra" }));
  expect(await screen.findByText("local:/repertorio/5/editar")).toBeInTheDocument();
});

test("Excluir pede confirmação, faz o DELETE e volta ao repertório", async () => {
  const chamadas = simularApi((c) => (c.metodo === "DELETE" ? json(204) : json(200, musica)), como("lider"));
  montar(<Musica />, "/repertorio/:id", "/repertorio/5");
  await screen.findByText("Glória");
  await userEvent.click(screen.getByRole("button", { name: "Mais ações" }));
  await userEvent.click(screen.getByRole("menuitem", { name: "Excluir música" }));
  const dialogo = screen.getByRole("alertdialog", { name: "Excluir “Felicidade no Serviço”?" });
  expect(within(dialogo).getByText("A cifra e o áudio desta música serão apagados.")).toBeInTheDocument();
  expect(chamadas.some((c) => c.metodo === "DELETE")).toBe(false);
  await userEvent.click(within(dialogo).getByRole("button", { name: "Excluir" }));
  expect(await screen.findByText("local:/repertorio")).toBeInTheDocument();
  expect(chamadas.at(-1)).toEqual({ caminho: "/musicas/5", metodo: "DELETE", corpo: undefined });
});

test("Cancelar a exclusão não apaga nada", async () => {
  const chamadas = simularApi(() => json(200, musica), como("lider"));
  montar(<Musica />, "/repertorio/:id", "/repertorio/5");
  await screen.findByText("Glória");
  await userEvent.click(screen.getByRole("button", { name: "Mais ações" }));
  await userEvent.click(screen.getByRole("menuitem", { name: "Excluir música" }));
  await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  expect(chamadas.some((c) => c.metodo === "DELETE")).toBe(false);
});
