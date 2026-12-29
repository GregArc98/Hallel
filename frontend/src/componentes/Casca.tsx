import { useEffect, useRef, useState, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { useSessao } from "../sessao/SessaoContexto";
import { BotaoSair } from "./BotaoSair";
import { Icone, type NomeIcone } from "./Icone";
import { iniciais } from "../util/nomes";

type Aba = { para: string; rotulo: string; icone: NomeIcone };

/** Moldura das telas logadas: barra superior com ≡, menu lateral e barra de abas (spec, seção 11). */
export function Casca({ titulo, children }: { titulo: string; children: ReactNode }) {
  const { eu } = useSessao();
  const [menuAberto, setMenuAberto] = useState(false);
  const botaoMenu = useRef<HTMLButtonElement>(null);
  const gaveta = useRef<HTMLDivElement>(null);

  const ministerio = eu?.ministerios.find((m) => m.status === "ativo");
  const abas: Aba[] = [{ para: "/", rotulo: "Início", icone: "home" }];
  if (ministerio?.papel === "lider") abas.push({ para: "/lider/membros", rotulo: "Ministério", icone: "groups" });

  function fechar() {
    setMenuAberto(false);
    botaoMenu.current?.focus();
  }

  useEffect(() => {
    if (!menuAberto) return;
    gaveta.current?.querySelector<HTMLElement>("button, a")?.focus();
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuAberto(false);
        botaoMenu.current?.focus();
      }
    };
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [menuAberto]);

  return (
    <div className={abas.length > 1 ? "casca casca--com-abas" : "casca"}>
      <header className="barra-superior">
        <button ref={botaoMenu} type="button" className="botao-icone barra-superior__menu" aria-label="Abrir menu"
          aria-expanded={menuAberto} onClick={() => setMenuAberto(true)}>
          <Icone nome="menu" />
        </button>
        <div className="barra-superior__titulos">
          <h1 className="barra-superior__titulo">{titulo}</h1>
          {ministerio && <p className="barra-superior__ministerio">{ministerio.nome}</p>}
        </div>
      </header>

      <main className="casca__conteudo">{children}</main>

      {abas.length > 1 && (
        <nav className="abas" aria-label="Navegação principal">
          {abas.map((a) => (
            <NavLink key={a.para} to={a.para} end className="abas__item">
              <span className="abas__indicador"><Icone nome={a.icone} /></span>
              <span className="abas__rotulo">{a.rotulo}</span>
            </NavLink>
          ))}
        </nav>
      )}

      {menuAberto && (
        <>
          <div className="veu" data-testid="veu-menu" onClick={fechar} />
          <div ref={gaveta} className="gaveta" role="dialog" aria-modal="true" aria-label="Menu">
            {eu && (
              <div className="gaveta__perfil">
                <span className="gaveta__foto" aria-hidden="true">{iniciais(eu.pessoa.nome)}</span>
                <span className="gaveta__perfil-texto">
                  <span className="gaveta__nome">{eu.pessoa.nome}</span>
                  <span className="gaveta__email">{eu.pessoa.email}</span>
                </span>
              </div>
            )}
            <div className="gaveta__fim">
              <hr className="divisor" />
              <BotaoSair comoItemDeMenu />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

