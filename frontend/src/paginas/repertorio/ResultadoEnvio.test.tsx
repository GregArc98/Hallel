import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Eu } from "../../api/cliente";
import { SessaoProvider } from "../../sessao/SessaoContexto";
import { json, simularApi } from "../apoio-teste";
import { EditarMusica } from "./EditarMusica";
import type { EnvioSalvo } from "./envio";
import { ResultadoEnvio } from "./ResultadoEnvio";

beforeEach(() => sessionStorage.clear());
afterEach(() => vi.unstubAllGlobals());

const eu: Eu = {
  pessoa: { id: 1, nome: "Ana Souza", email: "ana@x.com", nascimento: "1990-01-01" },
  ministerios: [{ id: 7, nome: "Louvor PIBSC", papel: "lider", status: "ativo", funcoes: [] }],
};
const envio: EnvioSalvo = {
  salvas: 1,
  total: 2,
  ignoradas: 0,
  falhas: [{
    id: "f0", nome: "Grande É o Senhor - Adhemar de Campos.docx", motivo: "Não achei a linha “Tom:”",
    titulo: "Grande É o Senhor", artista: "Adhemar de Campos", tom: null, cifra: "E\nGrande é o Senhor",
  }],
};

function Local() {
  return <div>local:{useLocation().pathname}</div>;
}

function abrir() {
  sessionStorage.setItem("hallel:envio", JSON.stringify(envio));
  render(
    <MemoryRouter initialEntries={["/repertorio/envio"]}>
      <SessaoProvider>
        <Routes>
          <Route path="/repertorio/envio" element={<ResultadoEnvio />} />
          <Route path="/repertorio/nova" element={<EditarMusica />} />
          <Route path="*" element={<Local />} />
        </Routes>
      </SessaoProvider>
    </MemoryRouter>,
  );
}

test("Mostra o saldo, o arquivo que não entrou e o motivo", async () => {
  simularApi(() => json(200, {}), eu);
  abrir();
  expect(await screen.findByText("1 de 2 já estão no repertório.")).toBeInTheDocument();
  expect(screen.getByText("1 arquivo não entrou")).toBeInTheDocument();
  expect(screen.getByText("Grande É o Senhor - Adhemar de Campos.docx")).toBeInTheDocument();
  expect(screen.getByText(/Não achei a linha “Tom:”/)).toBeInTheDocument();
});

test("Sem falhas, só o aviso e o botão Ver repertório", async () => {
  simularApi(() => json(200, {}), eu);
  sessionStorage.setItem("hallel:envio", JSON.stringify({ salvas: 3, total: 3, falhas: [] }));
  render(
    <MemoryRouter initialEntries={["/repertorio/envio"]}>
      <SessaoProvider>
        <Routes>
          <Route path="/repertorio/envio" element={<ResultadoEnvio />} />
          <Route path="*" element={<Local />} />
        </Routes>
      </SessaoProvider>
    </MemoryRouter>,
  );
  expect(await screen.findByText("3 de 3 já estão no repertório.")).toBeInTheDocument();
  expect(screen.queryByText(/não entr/)).not.toBeInTheDocument();
  expect(screen.queryByText(/ignorad/)).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Ver repertório" }));
  expect(await screen.findByText("local:/repertorio")).toBeInTheDocument();
});

test.each([
  [1, "1 cópia repetida foi ignorada."],
  [3, "3 cópias repetidas foram ignoradas."],
])("Com %i cópia(s) ignorada(s), mostra a linha suave", async (ignoradas, frase) => {
  simularApi(() => json(200, {}), eu);
  sessionStorage.setItem("hallel:envio", JSON.stringify({ salvas: 2, total: 2, ignoradas, falhas: [] }));
  render(
    <MemoryRouter initialEntries={["/repertorio/envio"]}>
      <SessaoProvider><Routes><Route path="/repertorio/envio" element={<ResultadoEnvio />} /></Routes></SessaoProvider>
    </MemoryRouter>,
  );
  expect(await screen.findByText("2 de 2 já estão no repertório.")).toBeInTheDocument();
  expect(screen.getByText(frase)).toHaveClass("texto-suave");
});

test("Corrigir abre o editor com o título; salvar faz o POST, tira a falha e volta ao resultado", async () => {
  const chamadas = simularApi(() => json(201, { id: 9, titulo: "Grande É o Senhor", artista: null, tom_original: "E", cifra: "" }), eu);
  abrir();
  await userEvent.click(await screen.findByRole("button", { name: "Corrigir" }));
  expect(screen.getByLabelText("Título")).toHaveValue("Grande É o Senhor");
  expect(screen.getByLabelText("Artista")).toHaveValue("Adhemar de Campos");
  await userEvent.type(screen.getByLabelText("Tom"), "E");
  await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
  expect(await screen.findByText("2 de 2 já estão no repertório.")).toBeInTheDocument();
  expect(screen.queryByText(/não entr/)).not.toBeInTheDocument();
  expect(chamadas.at(-1)).toEqual({
    caminho: "/ministerios/7/musicas",
    metodo: "POST",
    corpo: { titulo: "Grande É o Senhor", artista: "Adhemar de Campos", tom: "E", cifra: "E\nGrande é o Senhor" },
  });
  expect(JSON.parse(sessionStorage.getItem("hallel:envio")!)).toEqual({ salvas: 2, total: 2, ignoradas: 0, falhas: [] });
});

test("Corrigir com tom inválido cru e cifra nula abre o editor com Tom H e cifra vazia", async () => {
  simularApi(() => json(200, {}), eu);
  sessionStorage.setItem("hallel:envio", JSON.stringify({
    salvas: 0, total: 1,
    falhas: [{ id: "f0", nome: "x.docx", motivo: "O tom “H” não é válido.", titulo: "X", tom: "H", cifra: null }],
  }));
  render(
    <MemoryRouter initialEntries={["/repertorio/envio"]}>
      <SessaoProvider>
        <Routes>
          <Route path="/repertorio/envio" element={<ResultadoEnvio />} />
          <Route path="/repertorio/nova" element={<EditarMusica />} />
        </Routes>
      </SessaoProvider>
    </MemoryRouter>,
  );
  await userEvent.click(await screen.findByRole("button", { name: "Corrigir" }));
  expect(screen.getByLabelText("Tom")).toHaveValue("H");
  expect(screen.getByLabelText("Cifra")).toHaveValue("");
});

test("Dois arquivos de mesmo nome: corrigir um mantém o outro", async () => {
  const chamadas = simularApi(() => json(201, { id: 9, titulo: "X", artista: null, tom_original: "E", cifra: "" }), eu);
  const f = (id: string) => ({ id, nome: "x.docx", motivo: "m", titulo: "X", tom: "E", cifra: "E" });
  sessionStorage.setItem("hallel:envio", JSON.stringify({ salvas: 0, total: 2, falhas: [f("f0"), f("f1")] }));
  render(
    <MemoryRouter initialEntries={["/repertorio/envio"]}>
      <SessaoProvider>
        <Routes>
          <Route path="/repertorio/envio" element={<ResultadoEnvio />} />
          <Route path="/repertorio/nova" element={<EditarMusica />} />
        </Routes>
      </SessaoProvider>
    </MemoryRouter>,
  );
  await userEvent.click((await screen.findAllByRole("button", { name: "Corrigir" }))[0]);
  await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
  expect(await screen.findByText("1 arquivo não entrou")).toBeInTheDocument();
  expect(chamadas.length).toBeGreaterThan(0);
  expect(JSON.parse(sessionStorage.getItem("hallel:envio")!).falhas.map((x: { id: string }) => x.id)).toEqual(["f1"]);
});

test("Envio guardado com formato inválido é tratado como vazio", async () => {
  simularApi(() => json(200, {}), eu);
  sessionStorage.setItem("hallel:envio", JSON.stringify({ salvas: "1" }));
  render(
    <MemoryRouter initialEntries={["/repertorio/envio"]}>
      <SessaoProvider><Routes><Route path="/repertorio/envio" element={<ResultadoEnvio />} /></Routes></SessaoProvider>
    </MemoryRouter>,
  );
  expect(await screen.findByText("Nenhum envio recente.")).toBeInTheDocument();
});
