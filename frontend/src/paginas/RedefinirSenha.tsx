import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, ApiErro } from "../api/cliente";
import { Aviso } from "../componentes/Aviso";
import { Botao } from "../componentes/Botao";
import { BotaoMostrarSenha } from "../componentes/BotaoMostrarSenha";
import { Campo } from "../componentes/Campo";
import { TelaConta } from "../componentes/TelaConta";

export function RedefinirSenha() {
  const navegar = useNavigate();
  const [params] = useSearchParams();
  const token = params.get("token");
  const [senha, setSenha] = useState("");
  const [repetida, setRepetida] = useState("");
  const [mostrar, setMostrar] = useState(false);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [pronto, setPronto] = useState(false);

  if (!token) {
    return (
      <TelaConta titulo="Nova senha" voltar="/entrar" icone="lock_reset">
        <Aviso tipo="erro">Link inválido. Peça um novo link.</Aviso>
        <Link className="botao botao--texto" to="/esqueci-senha">Pedir um novo link</Link>
      </TelaConta>
    );
  }

  if (pronto) {
    return (
      <TelaConta titulo="Nova senha" icone="lock_reset">
        <Aviso tipo="sucesso">Senha alterada. Entre com a nova senha.</Aviso>
        <Botao bloco onClick={() => navegar("/entrar")}>Entrar</Botao>
      </TelaConta>
    );
  }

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
      await api("/auth/redefinir-senha", { metodo: "POST", corpo: { token, senha } });
      setPronto(true);
    } catch (falha) {
      setErro(falha instanceof ApiErro ? falha.detalhe : "Algo deu errado. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  const tipo = mostrar ? "text" : "password";
  return (
    <TelaConta titulo="Nova senha" icone="lock_reset">
      <form onSubmit={enviar}>
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
        <Campo rotulo="Nova senha" icone="lock" type={tipo} autoComplete="new-password" required
          ajuda="Pelo menos 8 caracteres." value={senha} onChange={(e) => setSenha(e.target.value)}
          acao={<BotaoMostrarSenha mostrando={mostrar} aoAlternar={() => setMostrar(!mostrar)} />} />
        <Campo rotulo="Repetir a senha" icone="lock" type={tipo} autoComplete="new-password" required value={repetida}
          onChange={(e) => setRepetida(e.target.value)} />
        <Botao type="submit" bloco disabled={enviando}>Salvar nova senha</Botao>
      </form>
    </TelaConta>
  );
}
