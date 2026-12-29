import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, ApiErro } from "../api/cliente";
import { Aviso } from "../componentes/Aviso";
import { Botao } from "../componentes/Botao";
import { BotaoMostrarSenha } from "../componentes/BotaoMostrarSenha";
import { Campo } from "../componentes/Campo";
import { TelaConta } from "../componentes/TelaConta";
import { useSessao } from "../sessao/SessaoContexto";

/**
 * Só aceita caminho do próprio site. Quem decide é o próprio navegador: o caminho é resolvido
 * contra a origem atual e precisa continuar nela (pega "//x", "/\x" e "/<TAB>/x", que o
 * navegador limpa e vira outro site).
 */
function destinoSeguro(voltar: string | null): string {
  if (!voltar || !voltar.startsWith("/")) return "/";
  try {
    const url = new URL(voltar, window.location.origin);
    if (url.origin === window.location.origin && !/[\t\n\r]/.test(voltar)) {
      return url.pathname + url.search + url.hash;
    }
  } catch {
    /* caminho que nem vira URL: vai para o início */
  }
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
  const [mostrar, setMostrar] = useState(false);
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
    <TelaConta titulo="Entrar" comMarca>
      <form onSubmit={enviar}>
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
        <Campo rotulo="E-mail" icone="mail" type="email" autoComplete="email" required value={email}
          onChange={(e) => setEmail(e.target.value)} />
        <Campo rotulo="Senha" icone="lock" type={mostrar ? "text" : "password"} autoComplete="current-password" required
          value={senha} onChange={(e) => setSenha(e.target.value)}
          acao={<BotaoMostrarSenha mostrando={mostrar} aoAlternar={() => setMostrar(!mostrar)} />} />
        <div className="tela-conta__direita">
          <Link className="botao botao--texto" to="/esqueci-senha">Esqueci minha senha</Link>
        </div>
        <Botao type="submit" bloco disabled={enviando}>Entrar</Botao>
      </form>
      <p className="tela-conta__rodape">
        Não tem conta? <Link className="botao botao--texto" to={linkCriarConta(params.get("voltar"))}>Criar conta</Link>
      </p>
    </TelaConta>
  );
}
