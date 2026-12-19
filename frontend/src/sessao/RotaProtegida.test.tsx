import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";
import type { Eu, MinisterioDoUsuario } from "../api/cliente";
import { RotaProtegida } from "./RotaProtegida";
import { SessaoProvider } from "./SessaoContexto";

afterEach(() => vi.unstubAllGlobals());

const pessoa = { id: 1, nome: "Ana", email: "ana@x.com", nascimento: "1990-01-01" };
const min = (status: "pendente" | "ativo"): MinisterioDoUsuario => ({
  id: 1, nome: "Louvor", papel: "membro", status, funcoes: [],
});

function simular(eu: Eu | null) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
    eu
      ? new Response(JSON.stringify(eu), { status: 200 })
      : new Response(JSON.stringify({ detail: "Entre na sua conta para continuar." }), { status: 401 }),
  ));
}

function Local() {
  const l = useLocation();
  return <div>local:{l.pathname}{l.search}</div>;
}

function montar(inicial = "/", exigeMinisterio?: boolean) {
  render(
    <MemoryRouter initialEntries={[inicial]}>
      <SessaoProvider>
        <Routes>
          <Route path="/" element={<RotaProtegida><p>conteudo</p></RotaProtegida>} />
          <Route path="/livre" element={<RotaProtegida exigeMinisterio={exigeMinisterio}><p>livre</p></RotaProtegida>} />
          <Route path="*" element={<Local />} />
        </Routes>
      </SessaoProvider>
    </MemoryRouter>,
  );
}

test("RotaProtegida sem sessão redireciona para /entrar?voltar=/", async () => {
  simular(null);
  montar("/");
  expect(await screen.findByText("local:/entrar?voltar=%2F")).toBeInTheDocument();
});

test("RotaProtegida sem ministério vai para /ministerio/entrar", async () => {
  simular({ pessoa, ministerios: [] });
  montar("/");
  expect(await screen.findByText("local:/ministerio/entrar")).toBeInTheDocument();
});

test("RotaProtegida com ministério pendente redireciona para /ministerio/aguardando", async () => {
  simular({ pessoa, ministerios: [min("pendente")] });
  montar("/");
  expect(await screen.findByText("local:/ministerio/aguardando")).toBeInTheDocument();
});

test("RotaProtegida com ministério ativo mostra o conteúdo", async () => {
  simular({ pessoa, ministerios: [min("pendente"), min("ativo")] });
  montar("/");
  expect(await screen.findByText("conteudo")).toBeInTheDocument();
  // nada de renders anteriores pode ter sobrado no DOM
  expect(screen.queryByText(/^local:/)).not.toBeInTheDocument();
});

test("exigeMinisterio=false só exige sessão", async () => {
  simular({ pessoa, ministerios: [] });
  montar("/livre", false);
  expect(await screen.findByText("livre")).toBeInTheDocument();
});

test("exigeMinisterio=false sem sessão ainda vai para /entrar com voltar", async () => {
  simular(null);
  montar("/livre", false);
  expect(await screen.findByText("local:/entrar?voltar=%2Flivre")).toBeInTheDocument();
});
