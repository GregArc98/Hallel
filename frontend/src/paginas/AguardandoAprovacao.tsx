import { useState } from "react";
import { Navigate } from "react-router-dom";
import { Botao } from "../componentes/Botao";
import { BotaoSair } from "../componentes/BotaoSair";
import { TelaConta } from "../componentes/TelaConta";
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
    <TelaConta titulo="Aguardando aprovação" icone="hourglass_top">
      <p>Pedido enviado. Assim que o líder aprovar, você terá acesso ao ministério.</p>
      <Botao bloco disabled={atualizando} onClick={atualizar}>Atualizar</Botao>
      <BotaoSair />
    </TelaConta>
  );
}
