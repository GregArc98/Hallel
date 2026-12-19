import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api, ApiErro } from "../api/cliente";
import { Aviso } from "../componentes/Aviso";
import { Botao } from "../componentes/Botao";
import { Campo } from "../componentes/Campo";

export function EsqueciSenha() {
  const [email, setEmail] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (enviando) return;
    setErro("");
    setEnviando(true);
    try {
      await api("/auth/esqueci-senha", { metodo: "POST", corpo: { email } });
      setEnviado(true);
    } catch (falha) {
      setErro(falha instanceof ApiErro ? falha.detalhe : "Algo deu errado. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main>
      <h1>Esqueci minha senha</h1>
      {enviado ? (
        <Aviso tipo="sucesso">
          Se existir uma conta com esse e-mail, enviamos um link para criar uma nova senha. Confira também a caixa de spam.
        </Aviso>
      ) : (
        <form onSubmit={enviar}>
          {erro && <Aviso tipo="erro">{erro}</Aviso>}
          <Campo rotulo="E-mail" type="email" autoComplete="email" required value={email}
            onChange={(e) => setEmail(e.target.value)} />
          <Botao type="submit" bloco disabled={enviando}>Enviar link</Botao>
        </form>
      )}
      <p><Link to="/entrar">Voltar para entrar</Link></p>
    </main>
  );
}
