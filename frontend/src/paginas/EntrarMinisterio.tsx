import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { api, ApiErro } from "../api/cliente";
import { Aviso } from "../componentes/Aviso";
import { Botao } from "../componentes/Botao";
import { BotaoSair } from "../componentes/BotaoSair";
import { Campo } from "../componentes/Campo";
import { TelaConta } from "../componentes/TelaConta";
import { useSessao } from "../sessao/SessaoContexto";

export function EntrarMinisterio() {
  const { recarregar } = useSessao();
  const navegar = useNavigate();
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (enviando) return;
    setErro("");
    setEnviando(true);
    try {
      await api("/ministerios/entrar", { metodo: "POST", corpo: { codigo } });
      await recarregar();
      navegar("/ministerio/aguardando", { replace: true });
    } catch (falha) {
      setErro(falha instanceof ApiErro ? falha.detalhe : "Algo deu errado. Tente de novo.");
      setEnviando(false);
    }
  }

  return (
    <TelaConta titulo="Entrar no ministério" icone="groups">
      <form onSubmit={enviar}>
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
        <Campo rotulo="Código de convite" icone="key" autoCapitalize="none" autoCorrect="off" spellCheck={false}
          required value={codigo} onChange={(e) => setCodigo(e.target.value)}
          ajuda="Peça o código ao líder do ministério." />
        <Botao type="submit" bloco disabled={enviando}>Entrar no ministério</Botao>
      </form>
      <BotaoSair />
    </TelaConta>
  );
}
