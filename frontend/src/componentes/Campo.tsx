import { useId, type InputHTMLAttributes, type ReactNode } from "react";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  rotulo: string;
  ajuda?: string;
  erro?: string;
  /** Botão de ícone dentro do campo, à direita (ex.: mostrar senha). */
  acao?: ReactNode;
};

export function Campo({ rotulo, ajuda, erro, acao, ...resto }: Props) {
  const id = useId();
  const idAjuda = ajuda ? `${id}-ajuda` : undefined;
  const idErro = erro ? `${id}-erro` : undefined;
  return (
    <div className="campo">
      <label className="campo__rotulo" htmlFor={id}>{rotulo}</label>
      <div className={acao ? "campo__caixa campo__caixa--com-acao" : "campo__caixa"}>
        <input
          {...resto}
          id={id}
          className="campo__entrada"
          aria-invalid={erro ? true : undefined}
          aria-describedby={[idAjuda, idErro].filter(Boolean).join(" ") || undefined}
        />
        {acao && <span className="campo__acao">{acao}</span>}
      </div>
      {ajuda && <span id={idAjuda} className="campo__ajuda">{ajuda}</span>}
      {erro && <span id={idErro} className="campo__ajuda campo__ajuda--erro">{erro}</span>}
    </div>
  );
}
