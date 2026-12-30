import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ApiErro } from "../../api/cliente";
import { listarMusicas, type MusicaResumo } from "../../api/repertorio";
import { Aviso } from "../../componentes/Aviso";
import { Botao } from "../../componentes/Botao";
import { Casca } from "../../componentes/Casca";
import { Folha } from "../../componentes/Folha";
import { Icone } from "../../componentes/Icone";
import { useSessao } from "../../sessao/SessaoContexto";

/** Minúsculas e sem acento, para a busca e a ordem ignorarem as diferenças de grafia. */
const simples = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function Repertorio() {
  const { eu } = useSessao();
  const ministerio = eu?.ministerios.find((m) => m.status === "ativo");
  const mid = ministerio?.id;
  const lider = ministerio?.papel === "lider";
  const [musicas, setMusicas] = useState<MusicaResumo[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const [folha, setFolha] = useState(false);

  useEffect(() => {
    if (mid === undefined) return;
    let ativo = true;
    listarMusicas(mid)
      .then((lista) => ativo && setMusicas(lista))
      .catch((f) => ativo && setErro(f instanceof ApiErro ? f.detalhe : "Algo deu errado. Tente de novo."));
    return () => {
      ativo = false;
    };
  }, [mid]);

  const ordenadas = useMemo(
    () => (musicas ?? []).map((m) => ({ m, chave: simples(m.titulo) })).sort((a, b) => a.chave.localeCompare(b.chave, "pt-BR")),
    [musicas],
  );
  const visiveis = useMemo(() => {
    const termo = simples(busca.trim());
    return ordenadas.filter(({ m }) => !termo || simples(m.titulo).includes(termo) || simples(m.artista ?? "").includes(termo));
  }, [ordenadas, busca]);

  return (
    <Casca titulo="Repertório">
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      {!musicas && !erro && <p role="status" className="contagem-musicas">Carregando…</p>}
      {musicas && musicas.length === 0 && (
        <p className="contagem-musicas">
          {lider ? "Nenhuma música ainda. Toque em + Música para começar." : "O líder ainda não cadastrou músicas."}
        </p>
      )}
      {musicas && musicas.length > 0 && (
        <>
          <label className="busca">
            <Icone nome="search" />
            <input type="search" className="busca__campo" placeholder="Título ou artista" aria-label="Buscar música"
              value={busca} onChange={(e) => setBusca(e.target.value)} />
          </label>
          <p className="contagem-musicas" aria-live="polite">
            {visiveis.length === 1 ? "1 música" : `${visiveis.length} músicas`}
          </p>
          <ul className="lista">
            {visiveis.map(({ m }) => (
              <li key={m.id} className="lista__item">
                <Link to={`/repertorio/${m.id}`} className="lista__linha lista__link">
                  <span className="lista__texto">
                    <span className="lista__nome">{m.titulo}</span>
                    {m.artista && <span className="lista__apoio">{m.artista}</span>}
                  </span>
                  <span className="tom-lista" aria-label={`Tom original ${m.tom_original}`}>{m.tom_original}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      {lider && (
        <button type="button" className="fab" onClick={() => setFolha(true)}>
          <Icone nome="add" />Música
        </button>
      )}
      {folha && (
        <Folha titulo="Adicionar música" aoFechar={() => setFolha(false)}>
          <Botao variante="texto" bloco onClick={() => setFolha(false)}>Fechar</Botao>
        </Folha>
      )}
    </Casca>
  );
}
