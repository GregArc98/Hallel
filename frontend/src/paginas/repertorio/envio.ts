import type { FalhaImportacao } from "../../api/repertorio";

export type FalhaSaida = FalhaImportacao;
export type EnvioSalvo = { salvas: number; total: number; falhas: FalhaSaida[] };

export const CHAVE_ENVIO = "hallel:envio";

export function lerEnvio(): EnvioSalvo | null {
  try {
    const bruto = sessionStorage.getItem(CHAVE_ENVIO);
    return bruto ? (JSON.parse(bruto) as EnvioSalvo) : null;
  } catch {
    return null;
  }
}

export function gravarEnvio(envio: EnvioSalvo) {
  try {
    sessionStorage.setItem(CHAVE_ENVIO, JSON.stringify(envio));
  } catch {
    /* sem armazenamento: o resultado some ao sair da tela */
  }
}
