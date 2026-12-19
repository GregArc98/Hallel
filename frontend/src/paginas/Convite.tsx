import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { api, ApiErro } from "../api/cliente";
import { Aviso } from "../componentes/Aviso";
import { useSessao } from "../sessao/SessaoContexto";

/** Link de convite: sem conta vai criar uma; com conta pede a entrada no ministério. */
export function Convite() {
  const { codigo = "" } = useParams();
  const { eu, carregando, recarregar } = useSessao();
  const navegar = useNavigate();
  const [erro, setErro] = useState("");
  const enviado = useRef<string | null>(null);
  const logado = eu !== null;

  useEffect(() => {
    if (!logado || enviado.current === codigo) return;
    enviado.current = codigo;
    api("/ministerios/entrar", { metodo: "POST", corpo: { codigo } })
      .then(() => recarregar())
      .then(() => navegar("/ministerio/aguardando", { replace: true }))
      .catch((falha) => setErro(falha instanceof ApiErro ? falha.detalhe : "Algo deu errado. Tente de novo."));
  }, [logado, codigo, recarregar, navegar]);

  if (carregando) return <p role="status">Carregando…</p>;
  if (!eu) return <Navigate to={`/cadastro?convite=${encodeURIComponent(codigo)}`} replace />;
  if (erro) {
    return (
      <main>
        <h1>Convite</h1>
        <Aviso tipo="erro">{erro}</Aviso>
        <p><Link to="/ministerio/entrar">Digitar o código</Link></p>
      </main>
    );
  }
  return <p role="status">Entrando no ministério…</p>;
}
