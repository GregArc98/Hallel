import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { transporTom } from "../../cifra/acordes";
import { ApiErro } from "../../api/cliente";
import { excluirMusica, obterMusica, type Musica as DadosMusica } from "../../api/repertorio";
import { Aviso } from "../../componentes/Aviso";
import { Dialogo } from "../../componentes/Dialogo";
import { Casca } from "../../componentes/Casca";
import { Cifra } from "../../componentes/cifra/Cifra";
import { ControleTom } from "../../componentes/cifra/ControleTom";
import { Letra } from "../../componentes/cifra/Letra";
import { Icone } from "../../componentes/Icone";
import { MenuAcoes } from "../../componentes/MenuAcoes";
import { useSessao } from "../../sessao/SessaoContexto";

type Aba = "cifra" | "letra";
const CHAVE_ABA = "hallel:aba-musica";

function abaSalva(): Aba {
  try {
    return localStorage.getItem(CHAVE_ABA) === "letra" ? "letra" : "cifra";
  } catch {
    return "cifra";
  }
}

/** Uma tela por música: ao trocar de id, o estado (tom, carga) começa do zero. */
export function Musica() {
  const { id } = useParams();
  return <TelaMusica key={id} id={Number(id)} />;
}

function TelaMusica({ id }: { id: number }) {
  const { eu } = useSessao();
  const lider = eu?.ministerios.find((m) => m.status === "ativo")?.papel === "lider";
  const valido = Number.isInteger(id) && id > 0;
  const [musica, setMusica] = useState<DadosMusica | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [semitons, setSemitons] = useState(0);
  const [aba, setAba] = useState<Aba>(abaSalva);
  const navigate = useNavigate();
  const [excluindo, setExcluindo] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    if (!valido) return;
    let ativo = true;
    obterMusica(id)
      .then((m) => ativo && setMusica(m))
      .catch((f) => ativo && setErro(f instanceof ApiErro ? f.detalhe : "Algo deu errado. Tente de novo."));
    return () => {
      ativo = false;
    };
  }, [id, valido]);

  function escolher(nova: Aba) {
    setAba(nova);
    try {
      localStorage.setItem(CHAVE_ABA, nova);
    } catch {
      /* sem armazenamento: a escolha vale só nesta tela */
    }
  }

  async function excluir() {
    setOcupado(true);
    try {
      await excluirMusica(id);
      navigate("/repertorio");
    } catch (f) {
      setExcluindo(false);
      setOcupado(false);
      setErro(f instanceof ApiErro ? f.detalhe : "Algo deu errado. Tente de novo.");
    }
  }

  if (!musica) {
    return (
      <Casca titulo="Música" voltar="/repertorio">
        {erro || !valido ? <Aviso tipo="erro">{erro ?? "Música não encontrada."}</Aviso> : <p role="status" className="contagem-musicas">Carregando…</p>}
      </Casca>
    );
  }

  const tomAtual = transporTom(musica.tom_original, semitons);
  const acoes = lider ? (
    <MenuAcoes
      rotulo="Mais ações"
      itens={[
        { texto: "Editar cifra", icone: "edit", aoEscolher: () => navigate(`/repertorio/${id}/editar`) },
        { texto: "Excluir música", icone: "delete", perigo: true, aoEscolher: () => setExcluindo(true) },
      ]}
    />
  ) : undefined;

  return (
    <Casca titulo={musica.titulo} subtitulo={musica.artista ?? ""} voltar="/repertorio" acoes={acoes}>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      <div className="segmentado" role="group" aria-label="Ver">
        {(["cifra", "letra"] as const).map((a) => (
          <button key={a} type="button" aria-pressed={aba === a}
            className={aba === a ? "segmentado__op segmentado__op--ativo" : "segmentado__op"} onClick={() => escolher(a)}>
            {aba === a && <Icone nome="check" tamanho={18} />}
            {a === "cifra" ? "Cifra" : "Letra"}
          </button>
        ))}
      </div>
      <ControleTom tomOriginal={musica.tom_original} semitons={semitons} aoMudar={setSemitons} aba={aba} />
      {aba === "cifra" ? (
        <Cifra texto={musica.cifra} semitons={semitons} tomDestino={tomAtual} />
      ) : (
        <Letra texto={musica.cifra} />
      )}
      {excluindo && (
        <Dialogo titulo={`Excluir “${musica.titulo}”?`} texto="A cifra e o áudio desta música serão apagados." confirmar="Excluir"
          ocupado={ocupado} aoConfirmar={excluir} aoCancelar={() => setExcluindo(false)} />
      )}
    </Casca>
  );
}
