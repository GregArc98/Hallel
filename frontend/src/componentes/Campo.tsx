import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { Icone, type NomeIcone } from "./Icone";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "placeholder"> & {
  rotulo: string;
  ajuda?: string;
  erro?: string;
  /** Ícone à esquerda, dentro do campo. */
  icone?: NomeIcone;
  /** Botão de ícone dentro do campo, à direita (ex.: mostrar senha). */
  acao?: ReactNode;
};

/**
 * Campo contornado do M3 com rótulo flutuante: o rótulo fica dentro do campo
 * e sobe para a borda quando a pessoa digita, então nunca some (diferente de um placeholder).
 */
export function Campo({ rotulo, ajuda, erro, icone, acao, ...resto }: Props) {
  const id = useId();
  const idAjuda = ajuda ? `${id}-ajuda` : undefined;
  const idErro = erro ? `${id}-erro` : undefined;
  const classes = ["campo__caixa", icone && "campo__caixa--com-icone", acao && "campo__caixa--com-acao"].filter(Boolean).join(" ");
  return (
    <div className="campo">
      <div className={classes}>
        {icone && <span className="campo__icone"><Icone nome={icone} tamanho={22} /></span>}
        <input
          {...resto}
          id={id}
          placeholder=" "
          className="campo__entrada"
          aria-invalid={erro ? true : undefined}
          aria-describedby={[idAjuda, idErro].filter(Boolean).join(" ") || undefined}
        />
        <label className="campo__rotulo" htmlFor={id}>{rotulo}</label>
        {acao && <span className="campo__acao">{acao}</span>}
      </div>
      {ajuda && <span id={idAjuda} className="campo__ajuda">{ajuda}</span>}
      {erro && <span id={idErro} className="campo__ajuda campo__ajuda--erro">{erro}</span>}
    </div>
  );
}
