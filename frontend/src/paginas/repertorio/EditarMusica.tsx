import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { ApiErro } from "../../api/cliente";
import { criarMusica, obterMusica, salvarMusica } from "../../api/repertorio";
import { Aviso } from "../../componentes/Aviso";
import { Botao } from "../../componentes/Botao";
import { Casca } from "../../componentes/Casca";
import { Campo } from "../../componentes/Campo";
import { Cifra } from "../../componentes/cifra/Cifra";
import { Icone } from "../../componentes/Icone";
import { useSessao } from "../../sessao/SessaoContexto";
import { normalizarTom } from "../../cifra/acordes";
import { CHAVE_ENVIO, gravarEnvio, lerEnvio, type FalhaSaida } from "./envio";

const MSG_ERRO = "Algo deu errado. Tente de novo.";

/** Cadastra (rota `nova`, vazia ou vinda do Corrigir) ou edita (rota `:id/editar`) uma música. */
export function EditarMusica() {
  const { id } = useParams();
  return <Editor key={id ?? "nova"} id={id === undefined ? null : Number(id)} />;
}

function Editor({ id }: { id: number | null }) {
  const { eu } = useSessao();
  const navigate = useNavigate();
  const falha = (useLocation().state as { falha?: FalhaSaida } | null)?.falha;
  const mid = eu?.ministerios.find((m) => m.status === "ativo")?.id;
  const editando = id !== null;
  const valido = !editando || (Number.isInteger(id) && id > 0);

  const [carregado, setCarregado] = useState(!editando);
  const [titulo, setTitulo] = useState(falha?.titulo ?? "");
  const [artista, setArtista] = useState(falha?.artista ?? "");
  const [tom, setTom] = useState(falha?.tom ?? "");
  const [cifra, setCifra] = useState(falha?.cifra ?? "");
  const [aba, setAba] = useState<"editar" | "previa">("editar");
  const [erro, setErro] = useState<string | null>(valido ? null : "Música não encontrada.");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!editando || !valido) return;
    let ativo = true;
    obterMusica(id)
      .then((m) => {
        if (!ativo) return;
        setTitulo(m.titulo);
        setArtista(m.artista ?? "");
        setTom(m.tom_original);
        setCifra(m.cifra);
        setCarregado(true);
      })
      .catch((f) => ativo && setErro(f instanceof ApiErro ? f.detalhe : MSG_ERRO));
    return () => {
      ativo = false;
    };
  }, [id, editando, valido]);

  const avisoErro = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!erro) return;
    avisoErro.current?.focus();
    avisoErro.current?.scrollIntoView?.({ block: "nearest" });
  }, [erro]);

  const destinoCancelar = editando ? `/repertorio/${id}` : falha ? "/repertorio/envio" : "/repertorio";

  async function salvar() {
    setErro(null);
    setSalvando(true);
    const dados = { titulo: titulo.trim(), artista: artista.trim() || null, tom: tom.trim(), cifra };
    try {
      if (editando) {
        await salvarMusica(id, dados);
        navigate(`/repertorio/${id}`);
      } else if (mid === undefined) {
        setErro("Não achei o seu ministério. Entre de novo.");
        setSalvando(false);
      } else {
        const criada = await criarMusica(mid, dados);
        if (falha) {
          const envio = lerEnvio();
          if (envio) gravarEnvio({ ...envio, salvas: envio.salvas + 1, falhas: envio.falhas.filter((f) => f.id !== falha.id) });
          else sessionStorage.removeItem(CHAVE_ENVIO);
          navigate("/repertorio/envio");
        } else {
          navigate(`/repertorio/${criada.id}`);
        }
      }
    } catch (f) {
      setErro(f instanceof ApiErro ? f.detalhe : MSG_ERRO);
      setSalvando(false);
    }
  }

  const tomPrevia = normalizarTom(tom.trim()) ?? "C";
  const titulos = editando ? "Editar música" : "Nova música";

  return (
    <Casca titulo={titulos} subtitulo="" voltar={destinoCancelar}>
      {erro && <div ref={avisoErro} tabIndex={-1} className="aviso-foco"><Aviso tipo="erro">{erro}</Aviso></div>}
      {carregado && (
        <>
          <Campo rotulo="Título" value={titulo} maxLength={200} onChange={(e) => setTitulo(e.target.value)} />
          <div className="dupla">
            <Campo rotulo="Artista" ajuda="Ex.: Cantor Cristão" value={artista} maxLength={120} onChange={(e) => setArtista(e.target.value)} />
            <Campo rotulo="Tom" value={tom} maxLength={12} onChange={(e) => setTom(e.target.value)} />
          </div>
          <p className="dica-editor">Mudar aqui só corrige o nome do tom; os acordes ficam como estão.</p>

          <div className="segmentado editor-abas" role="group" aria-label="Ver">
            {([["editar", "Editar"], ["previa", "Prévia"]] as const).map(([a, texto]) => (
              <button key={a} type="button" aria-pressed={aba === a}
                className={aba === a ? "segmentado__op segmentado__op--ativo" : "segmentado__op"} onClick={() => setAba(a)}>
                {aba === a && <Icone nome="check" tamanho={18} />}
                {texto}
              </button>
            ))}
          </div>

          <div className="pc-duas">
            <section className={aba === "editar" ? "pc-painel" : "pc-painel pc-painel--oculto"}>
              <h3 className="pc-rotulo">Cifra, como no Word</h3>
              <p className="dica-editor">Os acordes ficam na linha de cima, alinhados com espaços, como no Word.</p>
              <textarea className="editor" aria-label="Cifra" value={cifra} maxLength={50000} spellCheck={false}
                autoCapitalize="off" autoCorrect="off" wrap="off" onChange={(e) => setCifra(e.target.value)} />
            </section>
            <section className={aba === "previa" ? "pc-painel" : "pc-painel pc-painel--oculto"}>
              <h3 className="pc-rotulo">Prévia no app</h3>
              <div className="previa-cifra" aria-label="Prévia da cifra">
                <Cifra texto={cifra} semitons={0} tomDestino={tomPrevia} />
              </div>
            </section>
          </div>

          <div className="acoes-fixas">
            <Botao variante="texto" onClick={() => navigate(destinoCancelar)}>Cancelar</Botao>
            <Botao disabled={salvando} onClick={salvar}>Salvar</Botao>
          </div>
        </>
      )}
    </Casca>
  );
}
