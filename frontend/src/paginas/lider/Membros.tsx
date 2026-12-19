import { useCallback, useEffect, useRef, useState } from "react";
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
  // Avisos ficam junto de quem os causou: "geral", "convite" ou "membro-<id>".
  const [avisos, setAvisos] = useState<Record<string, Aviso_>>({});
  const [ocupadas, setOcupadas] = useState<string[]>([]); // ações em andamento, ex.: "aprovar-21"
  const emAndamento = useRef(new Set<string>());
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

  const avisar = useCallback((chave: string, aviso: Aviso_ | null) => {
    setAvisos((atual) => {
      const { [chave]: _, ...resto } = atual;
      return aviso ? { ...resto, [chave]: aviso } : resto;
    });
  }, []);

  /** Roda uma ação uma vez por vez (cliques duplos são ignorados) e põe o erro junto de `chave`. */
  const tentar = useCallback(async (chave: string, acao: () => Promise<void>, trava?: string) => {
    if (trava) {
      if (emAndamento.current.has(trava)) return;
      emAndamento.current.add(trava);
      setOcupadas([...emAndamento.current]);
    }
    avisar(chave, null);
    try {
      await acao();
    } catch (falha) {
      avisar(chave, { tipo: "erro", texto: falha instanceof ApiErro ? falha.detalhe : "Algo deu errado. Tente de novo." });
    } finally {
      if (trava) {
        emAndamento.current.delete(trava);
        setOcupadas([...emAndamento.current]);
      }
    }
  }, [avisar]);

  useEffect(() => {
    void tentar("geral", carregar);
  }, [tentar, carregar]);

  const mostrar = (chave: string) => avisos[chave] && <Aviso tipo={avisos[chave].tipo}>{avisos[chave].texto}</Aviso>;
  const ocupada = (trava: string) => ocupadas.includes(trava);

  if (carregando) return <p role="status">Carregando…</p>;
  if (!ministerio) return <Navigate to="/" replace />;
  if (!dados) return avisos.geral ? <main>{mostrar("geral")}</main> : <p role="status">Carregando…</p>;

  const base = `/ministerios/${ministerio.id}`;
  const linkConvite = `${window.location.origin}/convite/${dados.codigo}`;
  const marcadas = (m: Membro) => escolhas[m.id] ?? [];

  const chaveDe = (m: Membro) => `membro-${m.id}`;
  const aprovar = (m: Membro) => tentar(chaveDe(m), async () => {
    await api(`${base}/membros/${m.id}/aprovar`, { metodo: "POST", corpo: { funcao_ids: marcadas(m) } });
    await carregar();
  }, `aprovar-${m.id}`);
  const salvarFuncoes = (m: Membro) => tentar(chaveDe(m), async () => {
    await api(`${base}/membros/${m.id}/funcoes`, { metodo: "PUT", corpo: { funcao_ids: marcadas(m) } });
    setEditando(null);
    await carregar();
  }, `salvar-${m.id}`);
  const remover = (m: Membro) => {
    if (!window.confirm(`Remover ${m.pessoa.nome} do ministério?`)) return;
    return tentar(chaveDe(m), async () => {
      await api(`${base}/membros/${m.id}`, { metodo: "DELETE" });
      await carregar();
    }, `remover-${m.id}`);
  };
  const gerarLinkSenha = (m: Membro) => tentar(chaveDe(m), async () => {
    const r = await api<{ url: string }>(`${base}/membros/${m.id}/link-senha`, { metodo: "POST" });
    setLinks((atual) => ({ ...atual, [m.id]: r.url }));
  }, `link-${m.id}`);
  const copiarLink = async (chave: string, url: string) => {
    const ok = await copiar(url);
    avisar(chave, ok ? { tipo: "sucesso", texto: "Link copiado." } : { tipo: "erro", texto: "Não foi possível copiar. Copie o link manualmente." });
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
    await copiarLink("convite", linkConvite);
  };
  const novoCodigo = () => {
    if (!window.confirm("O código atual vai parar de funcionar.")) return;
    return tentar("convite", async () => {
      await api(`${base}/codigo-convite`, { metodo: "POST" });
      await carregar();
    }, "codigo");
  };

  return (
    <main>
      <h1>Membros</h1>
      {mostrar("geral")}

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
              <Botao aria-label={`Aprovar ${m.pessoa.nome}`} disabled={marcadas(m).length === 0 || ocupada(`aprovar-${m.id}`)}
                onClick={() => aprovar(m)}>Aprovar</Botao>
              {mostrar(chaveDe(m))}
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
                    <Botao aria-label={`Salvar funções de ${m.pessoa.nome}`} disabled={marcadas(m).length === 0 || ocupada(`salvar-${m.id}`)}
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
                    disabled={ocupada(`link-${m.id}`)} onClick={() => gerarLinkSenha(m)}>Gerar link de senha</Botao>
                  {m.pessoa.id !== eu?.pessoa.id && (
                    <Botao variante="secundario" aria-label={`Remover ${m.pessoa.nome}`}
                      disabled={ocupada(`remover-${m.id}`)} onClick={() => remover(m)}>Remover</Botao>
                  )}
                </div>
              )}
              {links[m.id] && (
                <div>
                  <p className="quebra">{links[m.id]}</p>
                  <div className="acoes">
                    <Botao onClick={() => copiarLink(chaveDe(m), links[m.id])}>Copiar</Botao>
                    <a className="botao link-botao" target="_blank" rel="noopener noreferrer"
                      href={"https://wa.me/?text=" + encodeURIComponent(
                        `Olá, ${primeiroNome(m.pessoa.nome)}! Use este link para criar uma nova senha no Hallel (vale por 24 horas): ${links[m.id]}`,
                      )}>Enviar pelo WhatsApp</a>
                  </div>
                </div>
              )}
              {mostrar(chaveDe(m))}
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
          <Botao variante="secundario" disabled={ocupada("codigo")} onClick={novoCodigo}>Gerar novo código</Botao>
        </div>
        {mostrar("convite")}
      </section>
    </main>
  );
}
