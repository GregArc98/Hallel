import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Icone, type NomeIcone } from "./Icone";
import { Marca } from "./Marca";

type Props = {
  titulo: string;
  /** Tela de entrada: o logotipo no topo faz as vezes do título (que fica só para o leitor de tela). */
  comMarca?: boolean;
  /** Rota da seta de voltar, na barra do topo. */
  voltar?: string;
  /** Com ícone, o conteúdo vem num cartão central com o ícone num círculo em cima. */
  icone?: NomeIcone;
  children: ReactNode;
};

/** Moldura das telas de conta, no verde-escuro do logo da PIBSC. */
export function TelaConta({ titulo, comMarca = false, voltar, icone, children }: Props) {
  return (
    <div className={comMarca ? "tela-conta tela-conta--painel" : "tela-conta tela-conta--verde"}>
      {comMarca ? (
        <header className="tela-conta__marca">
          <Marca tamanho={72} />
          <h1 className="so-leitor">{titulo}</h1>
        </header>
      ) : (
        <header className="tela-conta__barra">
          {voltar && (
            <Link to={voltar} className="botao-icone tela-conta__voltar" aria-label="Voltar"><Icone nome="arrow_back" /></Link>
          )}
          <h1 className="tela-conta__titulo">{titulo}</h1>
        </header>
      )}
      <main className={comMarca ? "tela-conta__conteudo tela-conta__painel" : "tela-conta__conteudo"}>
        {icone ? (
          <div className="tela-conta__cartao">
            <span className="tela-conta__selo"><Icone nome={icone} tamanho={28} /></span>
            {children}
          </div>
        ) : children}
      </main>
    </div>
  );
}
