import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSessao } from "../sessao/SessaoContexto";
import { Botao } from "./Botao";

export function BotaoSair() {
  const { sair } = useSessao();
  const navegar = useNavigate();
  const [saindo, setSaindo] = useState(false);

  async function aoClicar() {
    if (saindo) return;
    setSaindo(true);
    try {
      await sair();
      navegar("/entrar", { replace: true });
    } finally {
      setSaindo(false);
    }
  }

  return <Botao variante="secundario" bloco disabled={saindo} onClick={aoClicar}>Sair</Botao>;
}
