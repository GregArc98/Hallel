import { useCallback, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { api, ApiErro, type Funcao, type Membro } from "../../api/cliente";
import { Aviso } from "../../componentes/Aviso";
import { Botao } from "../../componentes/Botao";
import { useSessao } from "../../sessao/SessaoContexto";
import { copiar } from "../../util/areaTransferencia";

type Dados = { codigo: string; funcoes: Funcao[]; pendentes: Membro[]; ativos: Membro[] };
type Aviso_ = { tipo: "erro" | "sucesso"; texto: string };

const nomesDasFuncoes = (m: Membro) => m.funcoes.map((f) => f.nome).join(", ") || "Sem funções";
const primeiroNome = (nome: string) => nome.trim().split(/\s+/)[0];
const dataBr = (iso: string) => iso.split("-").reverse().join("/");

function Funcoes({ legenda, funcoes, marcadas, aoMudar }: {
  legenda: string; funcoes: Funcao[]; marcadas: number[]; aoMudar(ids: number[]): void;
}) {
  return (
    <fieldset className="funcoes">
      <legend>{legenda}</legend>
      {funcoes.map((f) => (
        <label key={f.id}>
          <input type="checkbox" checked={marcadas.includes(f.id)}
            onChange={(e) => {
              const novas = e.target.checked ? [...marcadas, f.id] : marcadas.filter((i) => i !== f.id);
              aoMudar(funcoes.filter((x) => novas.includes(x.id)).map((x) => x.id)); // na ordem da lista
            }} />
          {f.nome}
        </label>
      ))}
    </fieldset>
  );
}

export function Membros() {
  const { eu, carregando } = useSessao();
  const ministerio = eu?.ministerios.find((m) => m.papel === "lider" && m.status === "ativo");
  const id = ministerio?.id;
  const [dados, setDados] = useState<Dados | null>(null);
  const [aviso, setAviso] = useState<Aviso_ | null>(null);
  const [escolhas, setEscolhas] = useState<Record<number, number[]>>({}); // pendentes e edição, por membro
  const [editando, setEditando] = useState<number | null>(null);
  const [links, setLinks] = useState<Record<number, string>>({});

  const carregar = useCallback(async () => {
    if (id === undefined) return;
    const base = `/ministerios/${id}`;
    const [min, funcoes, pendentes, ativos] = await Promise.all([
      api<{ codigo_convite: string }>(base),
      api<Funcao[]>(`${base}/funcoes`),
      api<Membro[]>(`${base}/membros?status=pendente`),
      api<Membro[]>(`${base}/membros?status=ativo`),
    ]);
    setDados({ codigo: min.codigo_convite, funcoes, pendentes, ativos });
  }, [id]);

  const tentar = useCallback(async (acao: () => Promise<void>) => {
    setAviso(null);
    try {
      await acao();
    } catch (falha) {
      setAviso({ tipo: "erro", texto: falha instanceof ApiErro ? falha.detalhe : "Algo deu errado. Tente de novo." });
    }
  }, []);

  useEffect(() => {
    void tentar(carregar);
  }, [tentar, carregar]);

  if (carregando) return <p role="status">Carregando…</p>;
  if (!ministerio) return <Navigate to="/" replace />;
  if (!dados) return aviso ? <main><Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso></main> : <p role="status">Carregando…</p>;

  const base = `/ministerios/${ministerio.id}`;
  const linkConvite = `${window.location.origin}/convite/${dados.codigo}`;
  const marcadas = (m: Membro) => escolhas[m.id] ?? [];

  const aprovar = (m: Membro) => tentar(async () => {
    await api(`${base}/membros/${m.id}/aprovar`, { metodo: "POST", corpo: { funcao_ids: marcadas(m) } });
    await carregar();
  });
  const salvarFuncoes = (m: Membro) => tentar(async () => {
    await api(`${base}/membros/${m.id}/funcoes`, { metodo: "PUT", corpo: { funcao_ids: marcadas(m) } });
    setEditando(null);
    await carregar();
  });
  const remover = (m: Membro) => {
    if (!window.confirm(`Remover ${m.pessoa.nome} do ministério?`)) return;
    return tentar(async () => {
      await api(`${base}/membros/${m.id}`, { metodo: "DELETE" });
      await carregar();
    });
  };
  const gerarLinkSenha = (m: Membro) => tentar(async () => {
    const r = await api<{ url: string }>(`${base}/membros/${m.id}/link-senha`, { metodo: "POST" });
    setLinks({ ...links, [m.id]: r.url });
  });
  const copiarLink = async (url: string) => {
    const ok = await copiar(url);
    setAviso(ok ? { tipo: "sucesso", texto: "Link copiado." } : { tipo: "erro", texto: "Não foi possível copiar. Copie o link manualmente." });
  };
  const compartilhar = async () => {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: "Convite para o Hallel",
          text: `Entre no ministério ${ministerio.nome} no Hallel:`,
          url: linkConvite,
        });
      } catch {
        /* a pessoa fechou a janela de compartilhar */
      }
      return;
    }
    await copiarLink(linkConvite);
  };
  const novoCodigo = () => {
    if (!window.confirm("O código atual vai parar de funcionar.")) return;
    return tentar(async () => {
      await api(`${base}/codigo-convite`, { metodo: "POST" });
      await carregar();
    });
  };

  return (
    <main>
      <h1>Membros</h1>
      {aviso && <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>}

      <section aria-labelledby="titulo-pendentes">
        <h2 id="titulo-pendentes">Pendentes</h2>
        {dados.pendentes.length === 0 && <p>Ninguém esperando aprovação.</p>}
        <ul className="lista">
          {dados.pendentes.map((m) => (
            <li key={m.id} className="lista__item" aria-label={m.pessoa.nome}>
              <h3>{m.pessoa.nome}</h3>
              <p>{m.pessoa.email}</p>
              <p>{dataBr(m.pessoa.nascimento)}</p>
              <Funcoes legenda={`Funções de ${primeiroNome(m.pessoa.nome)}`} funcoes={dados.funcoes}
                marcadas={marcadas(m)} aoMudar={(ids) => setEscolhas({ ...escolhas, [m.id]: ids })} />
              <Botao aria-label={`Aprovar ${m.pessoa.nome}`} disabled={marcadas(m).length === 0}
                onClick={() => aprovar(m)}>Aprovar</Botao>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="titulo-ativos">
        <h2 id="titulo-ativos">Ativos</h2>
        <ul className="lista">
          {dados.ativos.map((m) => (
            <li key={m.id} className="lista__item" aria-label={m.pessoa.nome}>
              <h3>{m.pessoa.nome}</h3>
              <p>{nomesDasFuncoes(m)}</p>
              {editando === m.id ? (
                <>
                  <Funcoes legenda={`Funções de ${primeiroNome(m.pessoa.nome)}`} funcoes={dados.funcoes}
                    marcadas={marcadas(m)} aoMudar={(ids) => setEscolhas({ ...escolhas, [m.id]: ids })} />
                  <div className="acoes">
                    <Botao aria-label={`Salvar funções de ${m.pessoa.nome}`} disabled={marcadas(m).length === 0}
                      onClick={() => salvarFuncoes(m)}>Salvar</Botao>
                    <Botao variante="secundario" onClick={() => setEditando(null)}>Cancelar</Botao>
                  </div>
                </>
              ) : (
                <div className="acoes">
                  <Botao variante="secundario" aria-label={`Editar funções de ${m.pessoa.nome}`}
                    onClick={() => { setEscolhas({ ...escolhas, [m.id]: m.funcoes.map((f) => f.id) }); setEditando(m.id); }}>
                    Editar funções
                  </Botao>
                  <Botao variante="secundario" aria-label={`Gerar link de senha de ${m.pessoa.nome}`}
                    onClick={() => gerarLinkSenha(m)}>Gerar link de senha</Botao>
                  {m.pessoa.id !== eu?.pessoa.id && (
                    <Botao variante="secundario" aria-label={`Remover ${m.pessoa.nome}`}
                      onClick={() => remover(m)}>Remover</Botao>
                  )}
                </div>
              )}
              {links[m.id] && (
                <div>
                  <p className="quebra">{links[m.id]}</p>
                  <div className="acoes">
                    <Botao onClick={() => copiarLink(links[m.id])}>Copiar</Botao>
                    <a className="botao link-botao" target="_blank" rel="noopener noreferrer"
                      href={"https://wa.me/?text=" + encodeURIComponent(
                        `Olá, ${primeiroNome(m.pessoa.nome)}! Use este link para criar uma nova senha no Hallel (vale por 24 horas): ${links[m.id]}`,
                      )}>Enviar pelo WhatsApp</a>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="titulo-convite">
        <h2 id="titulo-convite">Convite</h2>
        <p>Código: <strong>{dados.codigo}</strong></p>
        <p className="quebra">{linkConvite}</p>
        <div className="acoes">
          <Botao onClick={compartilhar}>Compartilhar convite</Botao>
          <Botao variante="secundario" onClick={novoCodigo}>Gerar novo código</Botao>
        </div>
      </section>
    </main>
  );
}
