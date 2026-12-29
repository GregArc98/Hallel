export type Pessoa = { id: number; nome: string; email: string; nascimento: string };
export type Funcao = { id: number; nome: string };
export type MinisterioDoUsuario = {
  id: number;
  nome: string;
  papel: "lider" | "membro";
  status: "pendente" | "ativo";
  funcoes: Funcao[];
};
export type Eu = { pessoa: Pessoa; ministerios: MinisterioDoUsuario[] };
export type Membro = {
  id: number;
  pessoa: Pessoa;
  papel: "lider" | "membro";
  status: "pendente" | "ativo";
  funcoes: Funcao[];
};

const MENSAGEM_GENERICA = "Algo deu errado. Tente de novo.";

export class ApiErro extends Error {
  status: number;
  detalhe: string;
  constructor(status: number, detalhe: string) {
    super(detalhe);
    this.name = "ApiErro";
    this.status = status;
    this.detalhe = detalhe;
  }
}

type Opcoes = { metodo?: "GET" | "POST" | "PUT" | "DELETE"; corpo?: unknown };

export async function api<T>(caminho: string, opcoes: Opcoes = {}): Promise<T> {
  const { metodo = "GET", corpo } = opcoes;
  const headers: Record<string, string> = { Accept: "application/json" };
  const init: RequestInit = { method: metodo, credentials: "same-origin", headers };
  if (corpo !== undefined) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(corpo);
  }
  const resposta = await fetch("/api" + caminho, init);
  if (resposta.status === 204) return undefined as T;
  if (!resposta.ok) {
    let detalhe = MENSAGEM_GENERICA;
    try {
      const dados = await resposta.json();
      if (typeof dados?.detail === "string") detalhe = dados.detail;
    } catch {
      /* corpo sem JSON: fica a mensagem genérica */
    }
    throw new ApiErro(resposta.status, detalhe);
  }
  return (await resposta.json()) as T;
}
