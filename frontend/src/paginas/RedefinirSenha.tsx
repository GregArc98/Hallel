import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, ApiErro } from "../api/cliente";
import { Aviso } from "../componentes/Aviso";
import { Botao } from "../componentes/Botao";
import { Campo } from "../componentes/Campo";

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
      <main>
        <h1>Nova senha</h1>
        <Aviso tipo="erro">Link inválido. Peça um novo link.</Aviso>
        <p><Link to="/esqueci-senha">Pedir um novo link</Link></p>
      </main>
    );
  }

  if (pronto) {
    return (
      <main>
        <h1>Nova senha</h1>
        <Aviso tipo="sucesso">Senha alterada. Entre com a nova senha.</Aviso>
        <Botao bloco onClick={() => navegar("/entrar")}>Entrar</Botao>
      </main>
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
    <main>
      <h1>Nova senha</h1>
      <form onSubmit={enviar}>
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
        <Campo rotulo="Nova senha" type={tipo} autoComplete="new-password" required
          ajuda="Pelo menos 8 caracteres." value={senha} onChange={(e) => setSenha(e.target.value)} />
        <Campo rotulo="Repetir a senha" type={tipo} autoComplete="new-password" required value={repetida}
          onChange={(e) => setRepetida(e.target.value)} />
        <Botao variante="secundario" aria-pressed={mostrar} onClick={() => setMostrar(!mostrar)}>
          Mostrar senha
        </Botao>
        <Botao type="submit" bloco disabled={enviando}>Salvar nova senha</Botao>
      </form>
    </main>
  );
}
