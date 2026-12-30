import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { transporTom } from "../../cifra/acordes";
import { ApiErro } from "../../api/cliente";
import { obterMusica, type Musica as DadosMusica } from "../../api/repertorio";
import { Aviso } from "../../componentes/Aviso";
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
        { texto: "Editar cifra", icone: "edit", aoEscolher: () => {} },
        { texto: "Excluir música", icone: "delete", perigo: true, aoEscolher: () => {} },
      ]}
    />
  ) : undefined;

  return (
    <Casca titulo={musica.titulo} subtitulo={musica.artista ?? ""} voltar="/repertorio" acoes={acoes}>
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
    </Casca>
  );
}
