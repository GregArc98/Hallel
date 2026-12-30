import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ApiErro } from "../../api/cliente";
import { importar, listarMusicas, type MusicaResumo } from "../../api/repertorio";
import { Aviso } from "../../componentes/Aviso";
import { Casca } from "../../componentes/Casca";
import { Folha } from "../../componentes/Folha";
import { Icone } from "../../componentes/Icone";
import { useSessao } from "../../sessao/SessaoContexto";
import { gravarEnvio } from "./envio";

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
  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);
  const seletor = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  async function enviar(arquivos: File[]) {
    if (mid === undefined || arquivos.length === 0) return;
    setErroEnvio(null);
    setEnviando(true);
    try {
      const r = await importar(mid, arquivos);
      gravarEnvio({
        salvas: r.salvas.length,
        total: arquivos.length - r.ignoradas.length,
        ignoradas: r.ignoradas.length,
        falhas: r.falhas.map((f, i) => ({ ...f, id: `f${i}` })),
      });
      navigate("/repertorio/envio");
    } catch (f) {
      setErroEnvio(f instanceof ApiErro ? f.detalhe : "Algo deu errado. Tente de novo.");
      setEnviando(false);
    }
  }

  function fecharFolha() {
    setFolha(false);
    setErroEnvio(null);
  }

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
        <Folha titulo="Adicionar música" aoFechar={fecharFolha}>
          {erroEnvio && <Aviso tipo="erro">{erroEnvio}</Aviso>}
          {enviando && <p role="status" className="contagem-musicas">Enviando…</p>}
          <input ref={seletor} type="file" multiple accept=".docx" hidden aria-label="Arquivos do Word"
            onChange={(e) => {
              const arquivos = [...(e.target.files ?? [])];
              e.target.value = "";
              void enviar(arquivos);
            }} />
          <ul className="lista lista--sem-fundo">
            <li className="lista__item">
              <button type="button" className="lista__linha lista__link lista__botao" disabled={enviando} onClick={() => seletor.current?.click()}>
                <span className="bolha-icone"><Icone nome="upload_file" /></span>
                <span className="lista__texto">
                  <span className="lista__nome">Enviar arquivos do Word</span>
                  <span className="lista__apoio">Um ou vários .docx de uma vez</span>
                </span>
              </button>
            </li>
            <li className="lista__item">
              <button type="button" className="lista__linha lista__link lista__botao" disabled={enviando} onClick={() => navigate("/repertorio/nova")}>
                <span className="bolha-icone"><Icone nome="content_paste" /></span>
                <span className="lista__texto">
                  <span className="lista__nome">Colar o texto</span>
                  <span className="lista__apoio">Com os acordes na linha de cima, como no Word</span>
                </span>
              </button>
            </li>
          </ul>
        </Folha>
      )}
    </Casca>
  );
}
