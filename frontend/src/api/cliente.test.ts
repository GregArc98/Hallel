import { afterEach, expect, test, vi } from "vitest";
import { api, ApiErro } from "./cliente";

afterEach(() => vi.unstubAllGlobals());

function respostaJson(corpo: unknown, status: number) {
  return new Response(JSON.stringify(corpo), { status });
}

test("api lança ApiErro com detail da API", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respostaJson({ detail: "E-mail ou senha incorretos." }, 401)));
  const promessa = api("/auth/login", { metodo: "POST", corpo: {} });
  await expect(promessa).rejects.toBeInstanceOf(ApiErro);
  await expect(promessa).rejects.toMatchObject({ status: 401, detalhe: "E-mail ou senha incorretos." });
});

test("api devolve undefined em 204", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
  await expect(api("/auth/sair", { metodo: "POST" })).resolves.toBeUndefined();
});

test("detail não-texto (422) vira mensagem genérica", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respostaJson({ detail: [{ msg: "x" }] }, 422)));
  await expect(api("/auth/cadastro", { metodo: "POST", corpo: {} })).rejects.toMatchObject({
    status: 422,
    detalhe: "Algo deu errado. Tente de novo.",
  });
});

test("api envia JSON com credentials same-origin no caminho /api", async () => {
  const fetchMock = vi.fn().mockImplementation(async () => respostaJson({ ok: 1 }, 200));
  vi.stubGlobal("fetch", fetchMock);
  await expect(api("/eu")).resolves.toEqual({ ok: 1 });
  await api("/auth/login", { metodo: "POST", corpo: { a: 1 } });
  expect(fetchMock.mock.calls[0][0]).toBe("/api/eu");
  expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "GET", credentials: "same-origin" });
  const init = fetchMock.mock.calls[1][1];
  expect(init).toMatchObject({ method: "POST", body: JSON.stringify({ a: 1 }) });
  expect(init.headers["Content-Type"]).toBe("application/json");
});

test("corpo de erro que não é JSON vira mensagem genérica", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html>", { status: 500 })));
  await expect(api("/eu")).rejects.toMatchObject({ status: 500, detalhe: "Algo deu errado. Tente de novo." });
});
