import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, type Membro } from "../api/cliente";
import { BotaoSair } from "../componentes/BotaoSair";
import { useSessao } from "../sessao/SessaoContexto";

export function Inicio() {
  const { eu } = useSessao();
  const lider = eu?.ministerios.find((m) => m.papel === "lider" && m.status === "ativo");
  const liderId = lider?.id;
  const [pendentes, setPendentes] = useState<number | null>(null);

  useEffect(() => {
    if (liderId === undefined) return;
    let ativo = true;
    api<Membro[]>(`/ministerios/${liderId}/membros?status=pendente`)
      .then((lista) => ativo && setPendentes(lista.length))
      .catch(() => undefined); // o contador é só um aviso; sem ele o atalho continua funcionando
    return () => {
      ativo = false;
    };
  }, [liderId]);

  const primeiroNome = eu?.pessoa.nome.trim().split(/\s+/)[0] ?? "";

  return (
    <main>
      <h1>Olá, {primeiroNome}</h1>
      <div className="cartao">
        <p>Suas próximas escalas aparecem aqui em breve.</p>
      </div>
      {lider && (
        <p>
          <Link to="/lider/membros">
            Membros
            {pendentes ? <> <span className="contador">{pendentes === 1 ? "1 pendente" : `${pendentes} pendentes`}</span></> : null}
          </Link>
        </p>
      )}
      <BotaoSair />
    </main>
  );
}
