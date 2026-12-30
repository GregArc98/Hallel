import type { FalhaImportacao } from "../../api/repertorio";

export type FalhaSaida = FalhaImportacao & { id: string };
/** `total` não conta as cópias repetidas; `ignoradas` é quantas foram. */
export type EnvioSalvo = { salvas: number; total: number; ignoradas: number; falhas: FalhaSaida[] };

export const CHAVE_ENVIO = "hallel:envio";

export function lerEnvio(): EnvioSalvo | null {
  try {
    const bruto = sessionStorage.getItem(CHAVE_ENVIO);
    if (!bruto) return null;
    const v = JSON.parse(bruto) as Partial<EnvioSalvo> | null;
    if (!v || typeof v.salvas !== "number" || typeof v.total !== "number" || !Array.isArray(v.falhas)) return null;
    return {
      salvas: v.salvas,
      total: v.total,
      ignoradas: typeof v.ignoradas === "number" ? v.ignoradas : 0,
      falhas: v.falhas.map((f, i) => ({ ...f, id: f.id ?? `f${i}` })),
    };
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
