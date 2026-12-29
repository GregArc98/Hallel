import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, type Membro } from "../api/cliente";
import { Casca } from "../componentes/Casca";
import { Icone } from "../componentes/Icone";
import { useSessao } from "../sessao/SessaoContexto";
import { primeiroNome } from "../util/nomes";

export function Inicio() {
  const { eu } = useSessao();
  const lider = eu?.ministerios.find((m) => m.papel === "lider" && m.status === "ativo");
  const liderId = lider?.id;
  const [pendentes, setPendentes] = useState(0);

  useEffect(() => {
    if (liderId === undefined) return;
    let ativo = true;
    api<Membro[]>(`/ministerios/${liderId}/membros?status=pendente`)
      .then((lista) => ativo && setPendentes(lista.length))
      .catch(() => undefined); // é só um atalho; sem ele, a aba Ministério continua levando lá
    return () => {
      ativo = false;
    };
  }, [liderId]);

  return (
    <Casca titulo={`Olá, ${primeiroNome(eu?.pessoa.nome ?? "")}`}>
      <section aria-labelledby="titulo-proxima">
        <h2 id="titulo-proxima">Sua próxima escala</h2>
        <div className="cartao-vazio">
          <span className="bolha-icone"><Icone nome="event_upcoming" /></span>
          <p>Suas próximas escalas aparecem aqui em breve.</p>
        </div>
      </section>

      {pendentes > 0 && (
        <section aria-labelledby="titulo-resolver">
          <h2 id="titulo-resolver">Para você resolver</h2>
          <Link to="/lider/membros" className="cartao-acao">
            <span className="bolha-icone"><Icone nome="person_add" /></span>
            <span className="cartao-acao__texto">
              <span className="cartao-acao__titulo">Esperando aprovação</span>
              <span className="cartao-acao__apoio">
                {pendentes === 1 ? "1 pessoa pediu para entrar" : `${pendentes} pessoas pediram para entrar`}
              </span>
            </span>
            <span className="selo">{pendentes}</span>
          </Link>
        </section>
      )}
    </Casca>
  );
}
