import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSessao } from "../sessao/SessaoContexto";
import { Botao } from "./Botao";
import { Icone } from "./Icone";

/** Sair da conta. Na gaveta aparece como item de menu; nas telas de conta, como botão de texto. */
export function BotaoSair({ comoItemDeMenu = false }: { comoItemDeMenu?: boolean }) {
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

  if (comoItemDeMenu) {
    return (
      <button type="button" className="item-menu" disabled={saindo} onClick={aoClicar}>
        <Icone nome="logout" />Sair
      </button>
    );
  }
  return <Botao variante="texto" bloco disabled={saindo} onClick={aoClicar}>Sair</Botao>;
}
