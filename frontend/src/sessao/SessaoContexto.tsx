import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, ApiErro, type Eu } from "../api/cliente";

type Sessao = {
  eu: Eu | null;
  carregando: boolean;
  recarregar(): Promise<void>;
  sair(): Promise<void>;
};

const Contexto = createContext<Sessao | null>(null);

export function SessaoProvider({ children }: { children: ReactNode }) {
  const [eu, setEu] = useState<Eu | null>(null);
  const [carregando, setCarregando] = useState(true);

  const recarregar = useCallback(async () => {
    try {
      setEu(await api<Eu>("/eu"));
    } catch (erro) {
      if (erro instanceof ApiErro && erro.status === 401) setEu(null);
      else throw erro;
    } finally {
      setCarregando(false);
    }
  }, []);

  const sair = useCallback(async () => {
    await api<void>("/auth/sair", { metodo: "POST" });
    setEu(null);
  }, []);

  useEffect(() => {
    recarregar().catch(() => {
      setEu(null);
      setCarregando(false);
    });
  }, [recarregar]);

  const valor = useMemo(() => ({ eu, carregando, recarregar, sair }), [eu, carregando, recarregar, sair]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useSessao(): Sessao {
  const valor = useContext(Contexto);
  if (!valor) throw new Error("useSessao fora do SessaoProvider");
  return valor;
}
