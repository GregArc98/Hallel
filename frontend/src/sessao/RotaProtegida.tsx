import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useSessao } from "./SessaoContexto";

type Props = { children: ReactNode; exigeMinisterio?: boolean };

export function RotaProtegida({ children, exigeMinisterio = true }: Props) {
  const { eu, carregando } = useSessao();
  const local = useLocation();

  if (carregando) return <p role="status">Carregando…</p>;
  if (!eu) {
    const voltar = encodeURIComponent(local.pathname + local.search);
    return <Navigate to={`/entrar?voltar=${voltar}`} replace />;
  }
  if (!exigeMinisterio) return <>{children}</>;
  if (eu.ministerios.some((m) => m.status === "ativo")) return <>{children}</>;
  const destino = eu.ministerios.some((m) => m.status === "pendente")
    ? "/ministerio/aguardando"
    : "/ministerio/entrar";
  return <Navigate to={destino} replace />;
}
