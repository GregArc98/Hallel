import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import type { Eu } from "../../api/cliente";
import type { MusicaResumo } from "../../api/repertorio";
import { json, montar, simularApi } from "../apoio-teste";
import { Repertorio } from "./Repertorio";

afterEach(() => vi.unstubAllGlobals());

const pessoa = { id: 1, nome: "Ana Souza", email: "ana@x.com", nascimento: "1990-01-01" };
const como = (papel: "lider" | "membro"): Eu => ({
  pessoa,
  ministerios: [{ id: 7, nome: "Louvor PIBSC", papel, status: "ativo", funcoes: [] }],
});
const musicas: MusicaResumo[] = [
  { id: 1, titulo: "Noite de Paz", artista: "Cantor Cristão", tom_original: "E" },
  { id: 2, titulo: "Águas Purificadoras", artista: null, tom_original: "G" },
  { id: 3, titulo: "Grande é o Senhor", artista: "Adhemar", tom_original: "F#m" },
];

function abrir(papel: "lider" | "membro", lista: MusicaResumo[] = musicas) {
  const chamadas = simularApi(() => json(200, lista), como(papel));
  montar(<Repertorio />, "/repertorio", "/repertorio");
  return chamadas;
}

test("Membro vê a contagem, os títulos em ordem, os artistas e o tom em destaque", async () => {
  const chamadas = abrir("membro");
  expect(await screen.findByText("3 músicas")).toBeInTheDocument();
  expect(chamadas[0]).toEqual({ caminho: "/ministerios/7/musicas", metodo: "GET", corpo: undefined });
  const itens = screen.getAllByRole("listitem");
  expect(itens.map((i) => within(i).getByText(/^(Noite|Águas|Grande)/).textContent)).toEqual([
    "Águas Purificadoras", "Grande é o Senhor", "Noite de Paz",
  ]);
  expect(screen.getByText("Cantor Cristão")).toBeInTheDocument();
  expect(screen.getByLabelText("Tom original E")).toHaveTextContent("E");
  expect(screen.getByRole("link", { name: /Noite de Paz/ })).toHaveAttribute("href", "/repertorio/1");
});

test("A busca ignora acentos e maiúsculas, em título e artista", async () => {
  abrir("membro");
  await screen.findByText("3 músicas");
  await userEvent.type(screen.getByRole("searchbox", { name: "Buscar música" }), "PAZ");
  expect(screen.getByText("1 música")).toBeInTheDocument();
  expect(screen.getByText("Noite de Paz")).toBeInTheDocument();
  expect(screen.queryByText("Grande é o Senhor")).not.toBeInTheDocument();

  await userEvent.clear(screen.getByRole("searchbox"));
  await userEvent.type(screen.getByRole("searchbox"), "cantor cristao");
  expect(screen.getByText("Noite de Paz")).toBeInTheDocument();
  expect(screen.queryByText("Águas Purificadoras")).not.toBeInTheDocument();

  await userEvent.clear(screen.getByRole("searchbox"));
  await userEvent.type(screen.getByRole("searchbox"), "aguas");
  expect(screen.getByText("Águas Purificadoras")).toBeInTheDocument();
});

test("O membro não vê o botão Música; o líder vê e abre a folha", async () => {
  abrir("membro");
  await screen.findByText("3 músicas");
  expect(screen.queryByRole("button", { name: "Música" })).not.toBeInTheDocument();
});

test("Líder abre a folha Adicionar música pelo botão flutuante", async () => {
  abrir("lider");
  await userEvent.click(await screen.findByRole("button", { name: "Música" }));
  expect(screen.getByRole("dialog", { name: "Adicionar música" })).toBeInTheDocument();
});

test("Lista vazia: o líder é convidado a começar", async () => {
  abrir("lider", []);
  expect(await screen.findByText("Nenhuma música ainda. Toque em + Música para começar.")).toBeInTheDocument();
  expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
});

test("Lista vazia: o membro espera o líder", async () => {
  abrir("membro", []);
  expect(await screen.findByText("O líder ainda não cadastrou músicas.")).toBeInTheDocument();
});

test("Erro ao carregar vira aviso", async () => {
  simularApi(() => json(500, { detail: "Deu ruim." }), como("membro"));
  montar(<Repertorio />, "/repertorio", "/repertorio");
  expect(await screen.findByRole("alert")).toHaveTextContent("Deu ruim.");
});

test("Enquanto a lista carrega, mostra Carregando…", async () => {
  simularApi(() => new Promise<Response>(() => {}) as unknown as Response, como("membro"));
  montar(<Repertorio />, "/repertorio", "/repertorio");
  expect(await screen.findByRole("status")).toHaveTextContent("Carregando…");
});

test("Enviar arquivos do Word chama a importação e leva ao resultado", async () => {
  sessionStorage.clear();
  const chamadas = simularApi((c) => {
    if (c.metodo === "POST") {
      return json(200, {
        salvas: [musicas[0]],
        falhas: [{ nome: "b.docx", motivo: "Não achei a linha “Tom:”", titulo: "B", artista: null, tom: null, cifra: null }],
        ignoradas: ["a(1).docx"],
      });
    }
    return json(200, musicas);
  }, como("lider"));
  montar(<Repertorio />, "/repertorio", "/repertorio");
  await userEvent.click(await screen.findByRole("button", { name: "Música" }));
  expect(screen.getByRole("button", { name: /Colar o texto/ })).toBeInTheDocument();
  const docx = (n: string) => new File(["x"], n, { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
  await userEvent.upload(screen.getByLabelText("Arquivos do Word"), [docx("a.docx"), docx("b.docx"), docx("a(1).docx")]);
  expect(await screen.findByText("local:/repertorio/envio")).toBeInTheDocument();
  const post = chamadas.find((c) => c.metodo === "POST");
  expect(post!.caminho).toBe("/ministerios/7/musicas/importar");
  const enviados = (post!.corpo as { arquivos: { nome: string }[] }).arquivos;
  expect(enviados.map((a) => a.nome)).toEqual(["a.docx", "b.docx", "a(1).docx"]);
  // a cópia ignorada não conta no total
  expect(JSON.parse(sessionStorage.getItem("hallel:envio")!)).toMatchObject({ salvas: 1, total: 2, ignoradas: 1 });
});

test("Colar o texto leva ao editor vazio", async () => {
  abrir("lider");
  await userEvent.click(await screen.findByRole("button", { name: "Música" }));
  await userEvent.click(screen.getByRole("button", { name: /Colar o texto/ }));
  expect(await screen.findByText("local:/repertorio/nova")).toBeInTheDocument();
});
