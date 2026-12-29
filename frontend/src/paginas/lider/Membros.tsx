import { useCallback, useEffect, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import { api, ApiErro, type Funcao, type Membro } from "../../api/cliente";
import { Aviso } from "../../componentes/Aviso";
import { Botao } from "../../componentes/Botao";
import { Casca } from "../../componentes/Casca";
import { Dialogo } from "../../componentes/Dialogo";
import { FiltroFuncoes } from "../../componentes/FiltroFuncoes";
import { Folha } from "../../componentes/Folha";
import { Icone } from "../../componentes/Icone";
import { MenuAcoes, type ItemAcao } from "../../componentes/MenuAcoes";
import { useSessao } from "../../sessao/SessaoContexto";
import { copiar } from "../../util/areaTransferencia";
import { iniciais, primeiroNome } from "../../util/nomes";

type Dados = { codigo: string; funcoes: Funcao[]; pendentes: Membro[]; ativos: Membro[] };
type Aviso_ = { tipo: "erro" | "sucesso"; texto: string };
type Confirmacao = { tipo: "recusar" | "remover"; membro: Membro } | { tipo: "codigo" } | null;
type FolhaAberta = { tipo: "funcoes" | "link"; membro: Membro } | null;

const nomesDasFuncoes = (m: Membro) => m.funcoes.map((f) => f.nome).join(", ") || "Sem funções";
const dataBr = (iso: string) => iso.split("-").reverse().join("/");

export function Membros() {
  const { eu, carregando } = useSessao();
  const ministerio = eu?.ministerios.find((m) => m.papel === "lider" && m.status === "ativo");
  const id = ministerio?.id;
  const [dados, setDados] = useState<Dados | null>(null);
  // Avisos ficam junto de quem os causou: "geral", "convite", "membro-<id>" ou "link-<id>".
  const [avisos, setAvisos] = useState<Record<string, Aviso_>>({});
  const [ocupadas, setOcupadas] = useState<string[]>([]); // ações em andamento, ex.: "aprovar-21"
  const emAndamento = useRef(new Set<string>());
  const [escolhas, setEscolhas] = useState<Record<number, number[]>>({}); // pendentes e edição, por membro
  const [folha, setFolha] = useState<FolhaAberta>(null);
  const [confirmacao, setConfirmacao] = useState<Confirmacao>(null);
  const [links, setLinks] = useState<Record<number, string>>({});
  // Depois de recusar ou remover, a linha some; o foco vai para o título da seção (id guardado aqui).
  const focarDepois = useRef<string | null>(null);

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

  /**
   * Roda uma ação uma vez por vez (cliques duplos são ignorados) e põe o erro junto de `chave`.
   * Devolve false quando a ação já estava em andamento e não rodou de novo.
   */
  const tentar = useCallback(async (chave: string, acao: () => Promise<void>, trava?: string) => {
    if (trava) {
      if (emAndamento.current.has(trava)) return false;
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
    return true;
  }, [avisar]);

  useEffect(() => {
    void tentar("geral", carregar);
  }, [tentar, carregar]);

  useEffect(() => {
    if (!focarDepois.current) return;
    document.getElementById(focarDepois.current)?.focus();
    focarDepois.current = null;
  });

  const mostrar = (chave: string) => avisos[chave] && <Aviso tipo={avisos[chave].tipo}>{avisos[chave].texto}</Aviso>;
  const ocupada = (trava: string) => ocupadas.includes(trava);

  if (carregando) return <p role="status">Carregando…</p>;
  if (!ministerio) return <Navigate to="/" replace />;
  if (!dados) {
    return <Casca titulo="Ministério">{avisos.geral ? mostrar("geral") : <p role="status">Carregando…</p>}</Casca>;
  }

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
    setFolha(null);
    await carregar();
  }, `salvar-${m.id}`);
  /** Recusar um pendente e remover um ativo usam a mesma rota. */
  const tirar = async (m: Membro) => {
    const rodou = await tentar(chaveDe(m), async () => {
      await api(`${base}/membros/${m.id}`, { metodo: "DELETE" });
      focarDepois.current = m.status === "pendente" ? "cabecalho-pendentes" : "cabecalho-ativos";
      await carregar();
    }, `remover-${m.id}`);
    if (rodou) setConfirmacao(null);
  };
  const gerarLinkSenha = (m: Membro) => tentar(chaveDe(m), async () => {
    const r = await api<{ url: string }>(`${base}/membros/${m.id}/link-senha`, { metodo: "POST" });
    setLinks((atual) => ({ ...atual, [m.id]: r.url }));
    setFolha({ tipo: "link", membro: m });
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
  const novoCodigo = async () => {
    const rodou = await tentar("convite", async () => {
      await api(`${base}/codigo-convite`, { metodo: "POST" });
      await carregar();
    }, "codigo");
    if (rodou) setConfirmacao(null);
  };

  const confirmando = (tipo: "recusar" | "remover", m: Membro) =>
    confirmacao !== null && confirmacao.tipo === tipo && confirmacao.membro.id === m.id;
  const folhaDe = (tipo: "funcoes" | "link", m: Membro) => folha !== null && folha.tipo === tipo && folha.membro.id === m.id;

  const acoesDe = (m: Membro): ItemAcao[] => {
    const itens: ItemAcao[] = [
      { texto: "Editar funções", icone: "edit", aoEscolher: () => {
        setEscolhas({ ...escolhas, [m.id]: m.funcoes.map((f) => f.id) });
        setFolha({ tipo: "funcoes", membro: m });
      } },
      { texto: "Gerar link de nova senha", icone: "key", aoEscolher: () => void gerarLinkSenha(m) },
    ];
    if (m.pessoa.id !== eu?.pessoa.id) {
      itens.push({ texto: "Remover do ministério", icone: "person_remove", perigo: true,
        aoEscolher: () => setConfirmacao({ tipo: "remover", membro: m }) });
    }
    return itens;
  };

  return (
    <Casca titulo="Ministério">
      {mostrar("geral")}

      <section aria-labelledby="titulo-pendentes">
        <h2 id="cabecalho-pendentes" tabIndex={-1}><span id="titulo-pendentes">Esperando aprovação</span>{dados.pendentes.length > 0 && <span className="contagem">{dados.pendentes.length}</span>}</h2>
        {dados.pendentes.length === 0 && <p className="texto-suave">Ninguém esperando aprovação.</p>}
        <ul className="pendentes">
          {dados.pendentes.map((m) => (
            <li key={m.id} className="cartao-pendente" aria-label={m.pessoa.nome}>
              <div className="pessoa">
                <span className="avatar" aria-hidden="true">{iniciais(m.pessoa.nome)}</span>
                <div className="pessoa__texto">
                  <h3 className="pessoa__nome">{m.pessoa.nome}</h3>
                  <p className="pessoa__apoio"><span>{m.pessoa.email}</span><span aria-hidden="true"> · </span><span>{dataBr(m.pessoa.nascimento)}</span></p>
                </div>
              </div>
              <FiltroFuncoes legenda={`Funções de ${primeiroNome(m.pessoa.nome)}`} funcoes={dados.funcoes}
                marcadas={marcadas(m)} aoMudar={(ids) => setEscolhas({ ...escolhas, [m.id]: ids })} />
              <div className="cartao-pendente__acoes">
                <Botao icone="check" aria-label={`Aprovar ${m.pessoa.nome}`}
                  disabled={marcadas(m).length === 0 || ocupada(`aprovar-${m.id}`)} onClick={() => aprovar(m)}>Aprovar</Botao>
                <Botao variante="perigo" icone="close" aria-label={`Recusar ${m.pessoa.nome}`}
                  onClick={() => setConfirmacao({ tipo: "recusar", membro: m })}>Recusar</Botao>
              </div>
              {marcadas(m).length === 0 && <p className="dica">Para aprovar, escolha ao menos uma função</p>}
              {mostrar(chaveDe(m))}
              {confirmando("recusar", m) && (
                <Dialogo titulo={`Recusar ${m.pessoa.nome}?`} confirmar="Recusar" ocupado={ocupada(`remover-${m.id}`)}
                  texto="O pedido é apagado. Para tentar de novo, a pessoa precisa usar o convite outra vez."
                  aoConfirmar={() => void tirar(m)} aoCancelar={() => setConfirmacao(null)} />
              )}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="titulo-ativos">
        <h2 id="cabecalho-ativos" tabIndex={-1}><span id="titulo-ativos">Membros</span><span className="contagem">{dados.ativos.length}</span></h2>
        <ul className="lista">
          {dados.ativos.map((m) => (
            <li key={m.id} className="lista__item" aria-label={m.pessoa.nome}>
              <div className="lista__linha">
                <span className="avatar" aria-hidden="true">{iniciais(m.pessoa.nome)}</span>
                <div className="lista__texto">
                  <span className="lista__nome">{m.pessoa.nome}</span>
                  {m.pessoa.id === eu?.pessoa.id && <span className="voce">você</span>}
                  <span className="lista__apoio">{nomesDasFuncoes(m)}</span>
                </div>
                <MenuAcoes rotulo={`Ações de ${m.pessoa.nome}`} itens={acoesDe(m)} />
              </div>
              {/* Com a folha aberta, o aviso aparece só dentro dela (senão o leitor de tela lê duas vezes). */}
              {!folhaDe("funcoes", m) && mostrar(chaveDe(m))}

              {folhaDe("funcoes", m) && (
                <Folha titulo={`Funções de ${m.pessoa.nome}`} aoFechar={() => setFolha(null)}>
                  <FiltroFuncoes legenda="Funções" funcoes={dados.funcoes} marcadas={marcadas(m)}
                    aoMudar={(ids) => setEscolhas({ ...escolhas, [m.id]: ids })} />
                  {mostrar(chaveDe(m))}
                  <div className="folha__acoes">
                    <Botao variante="texto" onClick={() => setFolha(null)}>Cancelar</Botao>
                    <Botao disabled={marcadas(m).length === 0 || ocupada(`salvar-${m.id}`)} onClick={() => salvarFuncoes(m)}>Salvar</Botao>
                  </div>
                </Folha>
              )}

              {folhaDe("link", m) && links[m.id] && (
                <Folha titulo="Link de nova senha" aoFechar={() => setFolha(null)}>
                  <p className="texto-suave">Para {primeiroNome(m.pessoa.nome)} criar uma senha nova. Vale por 24 horas.</p>
                  <p className="caixa-link quebra">{links[m.id]}</p>
                  {mostrar(`link-${m.id}`)}
                  <div className="folha__acoes folha__acoes--cheias">
                    <Botao variante="tonal" icone="content_copy" onClick={() => copiarLink(`link-${m.id}`, links[m.id])}>Copiar</Botao>
                    <a className="botao" target="_blank" rel="noopener noreferrer"
                      href={"https://wa.me/?text=" + encodeURIComponent(
                        `Olá, ${primeiroNome(m.pessoa.nome)}! Use este link para criar uma nova senha no Hallel (vale por 24 horas): ${links[m.id]}`,
                      )}><Icone nome="send" tamanho={20} />Enviar pelo WhatsApp</a>
                  </div>
                </Folha>
              )}

              {confirmando("remover", m) && (
                <Dialogo titulo={`Remover ${m.pessoa.nome}?`} confirmar="Remover" ocupado={ocupada(`remover-${m.id}`)}
                  texto="A pessoa deixa de ver as escalas e as músicas. Para voltar, precisa entrar com o convite e passar pela aprovação de novo."
                  aoConfirmar={() => void tirar(m)} aoCancelar={() => setConfirmacao(null)} />
              )}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="titulo-convite">
        <h2 id="titulo-convite">Convite</h2>
        <div className="cartao-convite">
          <p className="texto-suave">Código do ministério</p>
          <p className="codigo">{dados.codigo}</p>
          <p className="texto-suave">Quem entrar com o código fica esperando sua aprovação.</p>
          <p className="caixa-link quebra">{linkConvite}</p>
          <div className="cartao-convite__acoes">
            <Botao icone="share" onClick={compartilhar}>Compartilhar convite</Botao>
            <Botao variante="texto" disabled={ocupada("codigo")} onClick={() => setConfirmacao({ tipo: "codigo" })}>Gerar novo código</Botao>
          </div>
          {mostrar("convite")}
        </div>
        {confirmacao?.tipo === "codigo" && (
          <Dialogo titulo="Gerar novo código?" texto="O código atual vai parar de funcionar." confirmar="Gerar novo"
            ocupado={ocupada("codigo")} aoConfirmar={() => void novoCodigo()} aoCancelar={() => setConfirmacao(null)} />
        )}
      </section>
    </Casca>
  );
}
