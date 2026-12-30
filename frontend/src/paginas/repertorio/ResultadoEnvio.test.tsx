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
  falhas: [{ nome: "Grande É o Senhor.docx", motivo: "Não achei a linha “Tom:”", titulo: "Grande É o Senhor", tom: null, cifra: "E\nGrande é o Senhor" }],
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
  expect(screen.getByText("Grande É o Senhor.docx")).toBeInTheDocument();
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
  await userEvent.click(screen.getByRole("button", { name: "Ver repertório" }));
  expect(await screen.findByText("local:/repertorio")).toBeInTheDocument();
});

test("Corrigir abre o editor com o título; salvar faz o POST, tira a falha e volta ao resultado", async () => {
  const chamadas = simularApi(() => json(201, { id: 9, titulo: "Grande É o Senhor", artista: null, tom_original: "E", cifra: "" }), eu);
  abrir();
  await userEvent.click(await screen.findByRole("button", { name: "Corrigir" }));
  expect(screen.getByLabelText("Título")).toHaveValue("Grande É o Senhor");
  await userEvent.type(screen.getByLabelText("Tom"), "E");
  await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
  expect(await screen.findByText("2 de 2 já estão no repertório.")).toBeInTheDocument();
  expect(screen.queryByText(/não entr/)).not.toBeInTheDocument();
  expect(chamadas.at(-1)).toEqual({
    caminho: "/ministerios/7/musicas",
    metodo: "POST",
    corpo: { titulo: "Grande É o Senhor", artista: null, tom: "E", cifra: "E\nGrande é o Senhor" },
  });
  expect(JSON.parse(sessionStorage.getItem("hallel:envio")!)).toEqual({ salvas: 2, total: 2, falhas: [] });
});
