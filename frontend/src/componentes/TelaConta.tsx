import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Icone, type NomeIcone } from "./Icone";
import { Marca } from "./Marca";

type Props = {
  titulo: string;
  /** Tela de entrada: o logotipo no topo faz as vezes do título (que fica só para o leitor de tela). */
  comMarca?: boolean;
  /** Rota da seta de voltar, no topo. */
  voltar?: string;
  /** Ícone num círculo em cima do conteúdo do painel. */
  icone?: NomeIcone;
  children: ReactNode;
};

function Ondas() {
  return (
    <svg className="tela-conta__ondas" viewBox="0 0 360 120" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 70 C60 30 120 110 180 70 S300 30 360 70 V120 H0Z" />
      <path d="M0 90 C70 60 130 120 200 90 S310 60 360 90 V120 H0Z" />
    </svg>
  );
}

/** Moldura das telas de conta: topo no verde-escuro do logo, com ondas, e o conteúdo num painel claro. */
export function TelaConta({ titulo, comMarca = false, voltar, icone, children }: Props) {
  return (
    <div className={comMarca ? "tela-conta tela-conta--marca" : "tela-conta tela-conta--barra"}>
      {comMarca ? (
        <header className="tela-conta__topo tela-conta__topo--marca">
          <Marca tamanho={72} />
          <h1 className="so-leitor">{titulo}</h1>
          <Ondas />
        </header>
      ) : (
        <header className="tela-conta__topo tela-conta__topo--barra">
          {voltar && (
            <Link to={voltar} className="botao-icone tela-conta__voltar" aria-label="Voltar"><Icone nome="arrow_back" /></Link>
          )}
          <h1 className="tela-conta__titulo">{titulo}</h1>
          <Ondas />
        </header>
      )}
      <main className="tela-conta__painel">
        {icone && <span className="tela-conta__selo"><Icone nome={icone} tamanho={28} /></span>}
        {children}
      </main>
    </div>
  );
}
