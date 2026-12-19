import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, ApiErro } from "../api/cliente";
import { Aviso } from "../componentes/Aviso";
import { Botao } from "../componentes/Botao";
import { BotaoMostrarSenha } from "../componentes/BotaoMostrarSenha";
import { Campo } from "../componentes/Campo";
import { TelaConta } from "../componentes/TelaConta";
import { useSessao } from "../sessao/SessaoContexto";

export function Cadastro() {
  const { recarregar } = useSessao();
  const navegar = useNavigate();
  const [params] = useSearchParams();
  const convite = params.get("convite");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [repetida, setRepetida] = useState("");
  const [nascimento, setNascimento] = useState("");
  const [mostrar, setMostrar] = useState(false);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  const linkEntrar = convite ? `/entrar?voltar=${encodeURIComponent(`/convite/${encodeURIComponent(convite)}`)}` : "/entrar";

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (enviando) return;
    if (senha.length < 8) {
      setErro("A senha precisa ter pelo menos 8 caracteres.");
      return;
    }
    if (senha !== repetida) {
      setErro("As senhas não são iguais.");
      return;
    }
    setErro("");
    setEnviando(true);
    try {
      await api("/auth/cadastro", { metodo: "POST", corpo: { nome, email, senha, nascimento } });
      await recarregar();
      navegar(convite ? `/convite/${encodeURIComponent(convite)}` : "/", { replace: true });
    } catch (falha) {
      setErro(falha instanceof ApiErro ? falha.detalhe : "Algo deu errado. Tente de novo.");
      setEnviando(false);
    }
  }

  return (
    <TelaConta titulo="Criar conta" voltar={linkEntrar}>
      <form onSubmit={enviar}>
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
        <Campo rotulo="Nome e sobrenome" icone="person" autoComplete="name" required value={nome}
          onChange={(e) => setNome(e.target.value)} />
        <Campo rotulo="E-mail" icone="mail" type="email" autoComplete="email" required value={email}
          onChange={(e) => setEmail(e.target.value)} />
        <Campo rotulo="Data de nascimento" icone="cake" type="date" required value={nascimento}
          onChange={(e) => setNascimento(e.target.value)} />
        <Campo rotulo="Senha" icone="lock" type={mostrar ? "text" : "password"} autoComplete="new-password" required
          ajuda="Pelo menos 8 caracteres." value={senha} onChange={(e) => setSenha(e.target.value)}
          acao={<BotaoMostrarSenha mostrando={mostrar} aoAlternar={() => setMostrar(!mostrar)} />} />
        <Campo rotulo="Repetir a senha" icone="lock" type={mostrar ? "text" : "password"} autoComplete="new-password" required
          value={repetida} onChange={(e) => setRepetida(e.target.value)} />
        <Botao type="submit" bloco disabled={enviando}>Criar conta</Botao>
      </form>
      <p className="tela-conta__rodape">
        <Link className="botao botao--texto" to={linkEntrar}>Já tenho conta</Link>
      </p>
    </TelaConta>
  );
}
