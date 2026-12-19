import { useState } from "react";
import { Navigate } from "react-router-dom";
import { Botao } from "../componentes/Botao";
import { BotaoSair } from "../componentes/BotaoSair";
import { useSessao } from "../sessao/SessaoContexto";

export function AguardandoAprovacao() {
  const { eu, recarregar } = useSessao();
  const [atualizando, setAtualizando] = useState(false);

  if (eu?.ministerios.some((m) => m.status === "ativo")) return <Navigate to="/" replace />;

  async function atualizar() {
    setAtualizando(true);
    try {
      await recarregar();
    } finally {
      setAtualizando(false);
    }
  }

  return (
    <main>
      <h1>Aguardando aprovação</h1>
      <p>Pedido enviado. Assim que o líder aprovar, você terá acesso ao ministério.</p>
      <Botao bloco disabled={atualizando} onClick={atualizar}>Atualizar</Botao>
      <BotaoSair />
    </main>
  );
}
