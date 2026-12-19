import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, ApiErro } from "../api/cliente";
import { Aviso } from "../componentes/Aviso";
import { Botao } from "../componentes/Botao";
import { Campo } from "../componentes/Campo";
import { TelaConta } from "../componentes/TelaConta";
import { useSessao } from "../sessao/SessaoContexto";

/** Só aceita caminho do próprio site: começa com "/" e não com "//" nem "/\". */
function destinoSeguro(voltar: string | null): string {
  if (voltar && voltar.startsWith("/") && !voltar.startsWith("//") && !voltar.startsWith("/\\")) return voltar;
  return "/";
}

/** Se a pessoa veio de um convite, "Criar conta" leva o código junto. */
function linkCriarConta(voltar: string | null): string {
  const m = voltar?.match(/^\/convite\/([^/?#]+)$/);
  return m ? `/cadastro?convite=${m[1]}` : "/cadastro";
}

export function Entrar() {
  const { recarregar } = useSessao();
  const navegar = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (enviando) return;
    setErro("");
    setEnviando(true);
    try {
      await api("/auth/login", { metodo: "POST", corpo: { email, senha } });
      await recarregar();
      navegar(destinoSeguro(params.get("voltar")), { replace: true });
    } catch (falha) {
      setErro(falha instanceof ApiErro ? falha.detalhe : "Algo deu errado. Tente de novo.");
      setEnviando(false);
    }
  }

  return (
    <TelaConta titulo="Entrar">
      <form onSubmit={enviar}>
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
        <Campo rotulo="E-mail" type="email" autoComplete="email" required value={email}
          onChange={(e) => setEmail(e.target.value)} />
        <Campo rotulo="Senha" type="password" autoComplete="current-password" required value={senha}
          onChange={(e) => setSenha(e.target.value)} />
        <Botao type="submit" bloco disabled={enviando}>Entrar</Botao>
      </form>
      <div className="tela-conta__links">
        <Link className="botao botao--texto" to="/esqueci-senha">Esqueci minha senha</Link>
        <Link className="botao botao--texto" to={linkCriarConta(params.get("voltar"))}>Criar conta</Link>
      </div>
    </TelaConta>
  );
}
