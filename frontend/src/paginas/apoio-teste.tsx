import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { vi } from "vitest";
import type { Eu } from "../api/cliente";
import { SessaoProvider } from "../sessao/SessaoContexto";

export type Chamada = { caminho: string; metodo: string; corpo: unknown };

export function json(status: number, corpo?: unknown) {
  return new Response(corpo === undefined ? null : JSON.stringify(corpo), { status });
}

/**
 * Troca o fetch por um falso. `/api/eu` responde 401 (ou `eu`, quando informado);
 * o resto vai para `tratar`.
 */
export function simularApi(tratar: (c: Chamada) => Response | Promise<Response>, eu?: Eu | (() => Eu)) {
  const chamadas: Chamada[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const c: Chamada = {
        caminho: String(url).replace(/^\/api/, ""),
        metodo: init?.method ?? "GET",
        corpo: init?.body ? JSON.parse(String(init.body)) : undefined,
      };
      if (c.caminho === "/eu") {
        if (eu) return json(200, typeof eu === "function" ? eu() : eu);
        return json(401, { detail: "Entre na sua conta para continuar." });
      }
      chamadas.push(c);
      return tratar(c);
    }),
  );
  return chamadas;
}

function Local() {
  const l = useLocation();
  return <div>local:{l.pathname}{l.search}</div>;
}

export function montar(pagina: ReactNode, caminho: string, entrada: string) {
  render(
    <MemoryRouter initialEntries={[entrada]}>
      <SessaoProvider>
        <Routes>
          <Route path={caminho} element={pagina} />
          <Route path="*" element={<Local />} />
        </Routes>
      </SessaoProvider>
    </MemoryRouter>,
  );
}
