import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Eu, Funcao, Membro } from "../../api/cliente";
import { json, montar, simularApi } from "../apoio-teste";
import { Membros } from "./Membros";

const lia = { id: 1, nome: "Lia Líder", email: "lia@x.com", nascimento: "1980-02-02" };
const bruno = { id: 2, nome: "Bruno Alves", email: "bruno@x.com", nascimento: "2000-03-09" };
const caio = { id: 3, nome: "Caio Dias", email: "caio@x.com", nascimento: "1995-07-21" };
const FUNCOES: Funcao[] = [{ id: 1, nome: "Baixo" }, { id: 2, nome: "Violão" }, { id: 3, nome: "Teclado" }];

const euLider: Eu = {
  pessoa: lia,
  ministerios: [{ id: 7, nome: "Louvor", papel: "lider", status: "ativo", funcoes: [] }],
};

let pendentes: Membro[];
let ativos: Membro[];
let codigo: string;
let segurar: Promise<void> | null; // quando definido, escritas ficam pendentes até liberar
let falharRemocao: boolean;
let falharFuncoes: boolean;

function api(c: { caminho: string; metodo: string; corpo: unknown }) {
  const { caminho, metodo, corpo } = c;
  if (caminho === "/ministerios/7") return json(200, { id: 7, nome: "Louvor", codigo_convite: codigo });
  if (caminho === "/ministerios/7/funcoes") return json(200, FUNCOES);
  if (caminho === "/ministerios/7/membros?status=pendente") return json(200, pendentes);
  if (caminho === "/ministerios/7/membros?status=ativo") return json(200, ativos);
  if (caminho === "/ministerios/7/membros/21/aprovar" && metodo === "POST") {
    const ids = (corpo as { funcao_ids: number[] }).funcao_ids;
    const aprovado: Membro = { ...pendentes[0], status: "ativo", funcoes: FUNCOES.filter((f) => ids.includes(f.id)) };
    pendentes = [];
    ativos = [...ativos, aprovado];
    return json(200, aprovado);
  }
  if (caminho === "/ministerios/7/membros/22/funcoes" && metodo === "PUT") {
    if (falharFuncoes) return json(409, { detail: "Não foi possível salvar." });
    const ids = (corpo as { funcao_ids: number[] }).funcao_ids;
    ativos = ativos.map((m) => (m.id === 22 ? { ...m, funcoes: FUNCOES.filter((f) => ids.includes(f.id)) } : m));
    return json(200, ativos[1]);
  }
  if (caminho === "/ministerios/7/membros/21" && metodo === "DELETE") {
    pendentes = pendentes.filter((m) => m.id !== 21);
    return json(204);
  }
  if (caminho === "/ministerios/7/membros/22" && metodo === "DELETE") {
    if (falharRemocao) return json(409, { detail: "Não foi possível remover." });
    ativos = ativos.filter((m) => m.id !== 22);
    return json(204);
  }
  if (caminho === "/ministerios/7/membros/22/link-senha" && metodo === "POST") {
    return json(201, { url: "http://localhost/redefinir-senha?token=abc", expira_em: "2026-12-20T10:00:00Z" });
  }
  if (caminho === "/ministerios/7/codigo-convite" && metodo === "POST") {
    codigo = "NOVO-1234";
    return json(201, { codigo });
  }
  return json(500, { detail: "inesperado " + metodo + " " + caminho });
}

beforeEach(() => {
  codigo = "ABCD-1234";
  segurar = null;
  falharRemocao = false;
  falharFuncoes = false;
  pendentes = [{ id: 21, pessoa: bruno, papel: "membro", status: "pendente", funcoes: [] }];
  ativos = [
    { id: 20, pessoa: lia, papel: "lider", status: "ativo", funcoes: [{ id: 1, nome: "Baixo" }] },
    { id: 22, pessoa: caio, papel: "membro", status: "ativo", funcoes: [{ id: 2, nome: "Violão" }] },
  ];
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Reflect.deleteProperty(navigator, "clipboard");
  Reflect.deleteProperty(navigator, "share");
});

function abrir(eu: Eu = euLider) {
  const chamadas = simularApi(async (c) => {
    if (segurar && c.metodo !== "GET") await segurar;
    return api(c);
  }, eu);
  montar(<Membros />, "/lider/membros", "/lider/membros");
  return chamadas;
}

const secao = async (nome: string) => within(await screen.findByRole("region", { name: nome }));
const linha = async (nome: string) => within(await screen.findByRole("listitem", { name: nome }));

/** Abre o ⋮ da pessoa e escolhe a ação. */
async function acao(nome: string, texto: RegExp | string) {
  await userEvent.click(await screen.findByRole("button", { name: `Ações de ${nome}` }));
  await userEvent.click(screen.getByRole("menuitem", { name: texto }));
}

/** Clica num botão da janela de confirmação aberta. */
const noDialogo = (botao: string) => userEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: botao }));

test("Aprovar fica desabilitado sem função marcada", async () => {
  abrir();
  const pendentesSecao = await secao("Esperando aprovação");
  expect(await pendentesSecao.findByText("Bruno Alves")).toBeInTheDocument();
  expect(pendentesSecao.getByText("bruno@x.com")).toBeInTheDocument();
  expect(pendentesSecao.getByText("09/03/2000")).toBeInTheDocument();
  const aprovar = pendentesSecao.getByRole("button", { name: /Aprovar/ });
  expect(aprovar).toBeDisabled();
  await userEvent.click(pendentesSecao.getByLabelText("Violão"));
  expect(aprovar).toBeEnabled();
  await userEvent.click(pendentesSecao.getByLabelText("Violão"));
  expect(aprovar).toBeDisabled();
});

test("Aprovar envia funcao_ids marcados e move a pessoa para Ativos", async () => {
  const chamadas = abrir();
  const pendentesSecao = await secao("Esperando aprovação");
  await userEvent.click(await pendentesSecao.findByLabelText("Violão"));
  await userEvent.click(pendentesSecao.getByLabelText("Teclado"));
  await userEvent.click(pendentesSecao.getByRole("button", { name: /Aprovar/ }));
  const ativosSecao = await secao("Membros");
  expect(await ativosSecao.findByText("Bruno Alves")).toBeInTheDocument();
  expect(ativosSecao.getByText("Violão, Teclado")).toBeInTheDocument();
  expect(within(screen.getByRole("region", { name: "Esperando aprovação" })).queryByText("Bruno Alves")).not.toBeInTheDocument();
  expect(chamadas.find((c) => c.metodo === "POST")).toEqual({
    caminho: "/ministerios/7/membros/21/aprovar", metodo: "POST", corpo: { funcao_ids: [2, 3] },
  });
});

test("Editar funções abre a folha e envia as funções marcadas", async () => {
  const chamadas = abrir();
  await acao("Caio Dias", "Editar funções");
  const folha = within(screen.getByRole("dialog", { name: "Funções de Caio Dias" }));
  expect(folha.getByLabelText("Violão")).toBeChecked();
  await userEvent.click(folha.getByLabelText("Baixo"));
  await userEvent.click(folha.getByRole("button", { name: "Salvar" }));
  expect(await (await linha("Caio Dias")).findByText("Baixo, Violão")).toBeInTheDocument();
  expect(screen.queryByRole("dialog", { name: "Funções de Caio Dias" })).not.toBeInTheDocument();
  expect(chamadas.find((c) => c.metodo === "PUT")).toEqual({
    caminho: "/ministerios/7/membros/22/funcoes", metodo: "PUT", corpo: { funcao_ids: [1, 2] },
  });
});

test("Cancelar na folha de funções não envia nada", async () => {
  const chamadas = abrir();
  await acao("Caio Dias", "Editar funções");
  await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(chamadas.some((c) => c.metodo === "PUT")).toBe(false);
});

test("Remover pede confirmação e só chama DELETE após confirmar", async () => {
  const chamadas = abrir();
  await acao("Caio Dias", /Remover/);
  expect(screen.getByRole("alertdialog", { name: "Remover Caio Dias?" })).toBeInTheDocument();
  await noDialogo("Cancelar");
  expect(chamadas.some((c) => c.metodo === "DELETE")).toBe(false);
  await acao("Caio Dias", /Remover/);
  await noDialogo("Remover");
  await waitFor(() => expect(screen.queryByRole("listitem", { name: "Caio Dias" })).not.toBeInTheDocument());
  expect(chamadas.filter((c) => c.metodo === "DELETE")).toEqual([
    { caminho: "/ministerios/7/membros/22", metodo: "DELETE", corpo: undefined },
  ]);
});

test("O líder não tem Remover no menu da própria linha", async () => {
  abrir();
  await userEvent.click(await screen.findByRole("button", { name: "Ações de Lia Líder" }));
  expect(screen.getByRole("menuitem", { name: "Editar funções" })).toBeInTheDocument();
  expect(screen.queryByRole("menuitem", { name: /Remover/ })).not.toBeInTheDocument();
});

test("Recusar pede confirmação e só chama DELETE do pendente após confirmar", async () => {
  const chamadas = abrir();
  const sec = await secao("Esperando aprovação");
  await userEvent.click(await sec.findByRole("button", { name: "Recusar Bruno Alves" }));
  expect(screen.getByRole("alertdialog", { name: "Recusar Bruno Alves?" })).toBeInTheDocument();
  await noDialogo("Cancelar");
  expect(chamadas.some((c) => c.metodo === "DELETE")).toBe(false);
  await userEvent.click(sec.getByRole("button", { name: "Recusar Bruno Alves" }));
  await noDialogo("Recusar");
  await waitFor(() => expect(sec.queryByText("Bruno Alves")).not.toBeInTheDocument());
  expect(chamadas.filter((c) => c.metodo === "DELETE")).toEqual([
    { caminho: "/ministerios/7/membros/21", metodo: "DELETE", corpo: undefined },
  ]);
});

test("Recusar fica disponível mesmo sem função marcada", async () => {
  abrir();
  const sec = await secao("Esperando aprovação");
  expect(await sec.findByRole("button", { name: "Recusar Bruno Alves" })).toBeEnabled();
  expect(sec.getByText("Para aprovar, escolha ao menos uma função")).toBeInTheDocument();
});

test("Link de senha abre a folha com WhatsApp e Copiar", async () => {
  const escrever = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { value: { writeText: escrever }, configurable: true });
  abrir();
  await acao("Caio Dias", "Gerar link de nova senha");
  const folha = within(await screen.findByRole("dialog", { name: "Link de nova senha" }));
  const url = "http://localhost/redefinir-senha?token=abc";
  expect(folha.getByText(url)).toBeInTheDocument();
  expect(folha.getByText("Para Caio criar uma senha nova. Vale por 24 horas.")).toBeInTheDocument();
  const texto = `Olá, Caio! Use este link para criar uma nova senha no Hallel (vale por 24 horas): ${url}`;
  const whats = folha.getByRole("link", { name: "Enviar pelo WhatsApp" });
  expect(whats).toHaveAttribute("href", "https://wa.me/?text=" + encodeURIComponent(texto));
  expect(whats).toHaveAttribute("target", "_blank");
  expect(whats).toHaveAttribute("rel", "noopener noreferrer");
  await userEvent.click(folha.getByRole("button", { name: "Copiar" }));
  expect(escrever).toHaveBeenCalledWith(url);
  expect(await folha.findByText("Link copiado.")).toBeInTheDocument();
});

test("Convite mostra código e link; Gerar novo código confirma e atualiza", async () => {
  const chamadas = abrir();
  const conviteSecao = await secao("Convite");
  expect(await conviteSecao.findByText("ABCD-1234")).toBeInTheDocument();
  expect(conviteSecao.getByText(`${window.location.origin}/convite/ABCD-1234`)).toBeInTheDocument();
  await userEvent.click(conviteSecao.getByRole("button", { name: "Gerar novo código" }));
  expect(screen.getByRole("alertdialog", { name: "Gerar novo código?" })).toHaveTextContent("O código atual vai parar de funcionar.");
  await noDialogo("Cancelar");
  expect(chamadas.some((c) => c.caminho.endsWith("/codigo-convite"))).toBe(false);
  await userEvent.click(conviteSecao.getByRole("button", { name: "Gerar novo código" }));
  await noDialogo("Gerar novo");
  expect(await conviteSecao.findByText("NOVO-1234")).toBeInTheDocument();
});

test("Compartilhar convite usa navigator.share quando existe", async () => {
  const compartilhar = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "share", { value: compartilhar, configurable: true });
  abrir();
  const conviteSecao = await secao("Convite");
  await userEvent.click(await conviteSecao.findByRole("button", { name: "Compartilhar convite" }));
  expect(compartilhar).toHaveBeenCalledWith(
    expect.objectContaining({ title: "Convite para o Hallel", url: `${window.location.origin}/convite/ABCD-1234` }),
  );
});

test("Compartilhar convite sem navigator.share copia o link", async () => {
  const escrever = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { value: { writeText: escrever }, configurable: true });
  abrir();
  const conviteSecao = await secao("Convite");
  await userEvent.click(await conviteSecao.findByRole("button", { name: "Compartilhar convite" }));
  expect(escrever).toHaveBeenCalledWith(`${window.location.origin}/convite/ABCD-1234`);
  expect(await conviteSecao.findByText("Link copiado.")).toBeInTheDocument();
});

test("Membro comum em /lider/membros é redirecionado para /", async () => {
  const chamadas = abrir({
    pessoa: bruno,
    ministerios: [{ id: 7, nome: "Louvor", papel: "membro", status: "ativo", funcoes: [] }],
  });
  expect(await screen.findByText("local:/")).toBeInTheDocument();
  expect(chamadas).toHaveLength(0);
});

test("Erro de uma ação aparece dentro da linha do membro", async () => {
  falharRemocao = true;
  abrir();
  await acao("Caio Dias", /Remover/);
  await noDialogo("Remover");
  const item = await linha("Caio Dias");
  expect(await item.findByRole("alert")).toHaveTextContent("Não foi possível remover.");
  expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
});

test("Nome longo mantém o ⋮ na linha", async () => {
  const longo = { id: 9, nome: "Maria Aparecida dos Santos Oliveira Ferreira", email: "m@x.com", nascimento: "1970-01-01" };
  ativos = [...ativos, { id: 29, pessoa: longo, papel: "membro", status: "ativo", funcoes: [] }];
  abrir();
  const item = await linha(longo.nome);
  expect(item.getByRole("button", { name: `Ações de ${longo.nome}` })).toBeInTheDocument();
  expect(item.getByText(longo.nome)).toHaveClass("lista__nome");
});

test("Segundo clique durante o envio não repete Aprovar", async () => {
  let liberar: () => void = () => {};
  segurar = new Promise<void>((r) => { liberar = r; });
  const chamadas = abrir();
  const pendentesSecao = await secao("Esperando aprovação");
  await userEvent.click(await pendentesSecao.findByLabelText("Violão"));
  const aprovar = pendentesSecao.getByRole("button", { name: /Aprovar/ });
  await userEvent.click(aprovar);
  await userEvent.click(aprovar);
  expect(chamadas.filter((c) => c.metodo === "POST")).toHaveLength(1);
  expect(aprovar).toBeDisabled();
  liberar();
  await secao("Membros");
});

test("Toque duplo no Remover do diálogo chama DELETE uma vez só", async () => {
  let liberar: () => void = () => {};
  segurar = new Promise<void>((r) => { liberar = r; });
  const chamadas = abrir();
  await acao("Caio Dias", /Remover/);
  const remover = within(screen.getByRole("alertdialog")).getByRole("button", { name: "Remover" });
  await userEvent.click(remover);
  await userEvent.click(remover);
  expect(chamadas.filter((c) => c.metodo === "DELETE")).toHaveLength(1);
  expect(remover).toBeDisabled();
  liberar();
  await waitFor(() => expect(screen.queryByRole("listitem", { name: "Caio Dias" })).not.toBeInTheDocument());
});

test("Toque duplo no Gerar novo do diálogo pede um código só", async () => {
  let liberar: () => void = () => {};
  segurar = new Promise<void>((r) => { liberar = r; });
  const chamadas = abrir();
  const conviteSecao = await secao("Convite");
  await userEvent.click(await conviteSecao.findByRole("button", { name: "Gerar novo código" }));
  const gerar = within(screen.getByRole("alertdialog")).getByRole("button", { name: "Gerar novo" });
  await userEvent.click(gerar);
  await userEvent.click(gerar);
  expect(chamadas.filter((c) => c.caminho.endsWith("/codigo-convite"))).toHaveLength(1);
  liberar();
  expect(await conviteSecao.findByText("NOVO-1234")).toBeInTheDocument();
});

test("Segundo clique durante o envio não repete Salvar nem Gerar link de senha", async () => {
  let liberar: () => void = () => {};
  segurar = new Promise<void>((r) => { liberar = r; });
  const chamadas = abrir();
  await acao("Caio Dias", "Gerar link de nova senha");
  await acao("Caio Dias", "Gerar link de nova senha");
  expect(chamadas.filter((c) => c.caminho.endsWith("/link-senha"))).toHaveLength(1);
  await acao("Caio Dias", "Editar funções");
  const salvar = within(screen.getByRole("dialog", { name: "Funções de Caio Dias" })).getByRole("button", { name: "Salvar" });
  await userEvent.click(salvar);
  await userEvent.click(salvar);
  expect(chamadas.filter((c) => c.metodo === "PUT")).toHaveLength(1);
  liberar();
  await waitFor(() => expect(screen.queryByRole("dialog", { name: "Funções de Caio Dias" })).not.toBeInTheDocument());
});

test("Cancelar a folha de funções devolve o foco ao ⋮ da pessoa", async () => {
  abrir();
  await acao("Caio Dias", "Editar funções");
  await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar" }));
  expect(screen.getByRole("button", { name: "Ações de Caio Dias" })).toHaveFocus();
});

test("Depois de remover alguém, o foco vai para o título Membros", async () => {
  abrir();
  await acao("Caio Dias", /Remover/);
  await noDialogo("Remover");
  await waitFor(() => expect(screen.queryByRole("listitem", { name: "Caio Dias" })).not.toBeInTheDocument());
  await waitFor(() => expect(screen.getByRole("heading", { name: /^Membros/ })).toHaveFocus());
});

test("Depois de recusar alguém, o foco vai para o título Esperando aprovação", async () => {
  abrir();
  const sec = await secao("Esperando aprovação");
  await userEvent.click(await sec.findByRole("button", { name: "Recusar Bruno Alves" }));
  await noDialogo("Recusar");
  await waitFor(() => expect(screen.getByRole("heading", { name: /^Esperando aprovação/ })).toHaveFocus());
});

test("Erro ao salvar funções aparece uma vez só, dentro da folha", async () => {
  falharFuncoes = true;
  abrir();
  await acao("Caio Dias", "Editar funções");
  const folha = within(screen.getByRole("dialog", { name: "Funções de Caio Dias" }));
  await userEvent.click(folha.getByRole("button", { name: "Salvar" }));
  expect(await folha.findByText("Não foi possível salvar.")).toBeInTheDocument();
  expect(screen.getAllByText("Não foi possível salvar.")).toHaveLength(1);
});
