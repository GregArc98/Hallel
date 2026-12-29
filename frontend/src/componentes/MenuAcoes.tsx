import { Fragment, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Icone, type NomeIcone } from "./Icone";
import { useEscape } from "./useEscape";

export type ItemAcao = { texto: string; icone: NomeIcone; perigo?: boolean; aoEscolher(): void };

/** Botão ⋮ com as ações raras de um item. As perigosas ficam por último, depois de um divisor. */
export function MenuAcoes({ rotulo, itens }: { rotulo: string; itens: ItemAcao[] }) {
  const [aberto, setAberto] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);

  function fechar(devolverFoco: boolean) {
    setAberto(false);
    if (devolverFoco) botao.current?.focus();
  }

  useEscape(aberto, () => fechar(true));

  useEffect(() => {
    if (!aberto) return;
    raiz.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const aoClicarFora = (e: MouseEvent) => {
      if (!raiz.current?.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener("mousedown", aoClicarFora);
    return () => document.removeEventListener("mousedown", aoClicarFora);
  }, [aberto]);

  function aoTeclar(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const opcoes = [...(raiz.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const atual = opcoes.indexOf(document.activeElement as HTMLElement);
    const passo = e.key === "ArrowDown" ? 1 : -1;
    opcoes[(atual + passo + opcoes.length) % opcoes.length]?.focus();
  }

  const comuns = itens.filter((i) => !i.perigo);
  const perigosos = itens.filter((i) => i.perigo);
  const item = (i: ItemAcao) => (
    <button key={i.texto} type="button" role="menuitem" className={i.perigo ? "item-menu item-menu--perigo" : "item-menu"}
      onClick={() => {
        fechar(true); // o foco volta ao ⋮ antes, para a folha ou o diálogo saber a quem devolvê-lo
        i.aoEscolher();
      }}>
      <Icone nome={i.icone} />{i.texto}
    </button>
  );

  return (
    <div ref={raiz} className="menu-acoes">
      <button ref={botao} type="button" className="botao-icone" aria-label={rotulo} aria-haspopup="menu"
        aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
        <Icone nome="more_vert" />
      </button>
      {aberto && (
        <div className="menu-acoes__lista" role="menu" aria-label={rotulo} onKeyDown={aoTeclar}>
          {comuns.map(item)}
          {perigosos.length > 0 && (
            <Fragment>
              {comuns.length > 0 && <hr className="divisor divisor--menu" role="separator" />}
              {perigosos.map(item)}
            </Fragment>
          )}
        </div>
      )}
    </div>
  );
}
