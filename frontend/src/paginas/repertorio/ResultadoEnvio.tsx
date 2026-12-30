import { useNavigate } from "react-router-dom";
import { Aviso } from "../../componentes/Aviso";
import { Botao } from "../../componentes/Botao";
import { Casca } from "../../componentes/Casca";
import { Icone } from "../../componentes/Icone";
import { lerEnvio } from "./envio";

/** Resultado do último envio de .docx: quantas entraram e, das que não entraram, o motivo e o atalho para corrigir. */
export function ResultadoEnvio() {
  const navigate = useNavigate();
  const envio = lerEnvio();
  const falhas = envio?.falhas ?? [];

  return (
    <Casca titulo="Enviar músicas" voltar="/repertorio">
      {envio ? (
        <>
          <div className="aviso aviso--sucesso envio-ok" role="status">
            <Icone nome="check_circle" />
            <span>{envio.salvas} de {envio.total} já estão no repertório.</span>
          </div>
          {envio.ignoradas > 0 && (
            <p className="texto-suave">
              {envio.ignoradas === 1 ? "1 cópia repetida foi ignorada." : `${envio.ignoradas} cópias repetidas foram ignoradas.`}
            </p>
          )}
          {falhas.length > 0 && (
            <>
              <p className="contagem-musicas">{falhas.length === 1 ? "1 arquivo não entrou" : `${falhas.length} arquivos não entraram`}</p>
              <ul className="lista">
                {falhas.map((f) => (
                  <li key={f.id} className="lista__item">
                    <div className="lista__linha">
                      <div className="lista__texto">
                        <div className="lista__nome">{f.nome}</div>
                        <span className="lista__apoio lista__apoio--erro"><Icone nome="error" tamanho={18} /> {f.motivo}</span>
                      </div>
                      <Botao variante="texto" onClick={() => navigate("/repertorio/nova", { state: { falha: f } })}>Corrigir</Botao>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      ) : (
        <Aviso tipo="info">Nenhum envio recente.</Aviso>
      )}
      <Botao bloco className="botao--topo" onClick={() => navigate("/repertorio")}>Ver repertório</Botao>
    </Casca>
  );
}
