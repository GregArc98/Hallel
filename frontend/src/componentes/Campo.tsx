import { useId, type InputHTMLAttributes } from "react";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  rotulo: string;
  ajuda?: string;
  erro?: string;
};

export function Campo({ rotulo, ajuda, erro, ...resto }: Props) {
  const id = useId();
  const idAjuda = ajuda ? `${id}-ajuda` : undefined;
  const idErro = erro ? `${id}-erro` : undefined;
  return (
    <div className="campo">
      <label className="campo__rotulo" htmlFor={id}>{rotulo}</label>
      <input
        {...resto}
        id={id}
        className="campo__entrada"
        aria-invalid={erro ? true : undefined}
        aria-describedby={[idAjuda, idErro].filter(Boolean).join(" ") || undefined}
      />
      {ajuda && <span id={idAjuda} className="campo__ajuda">{ajuda}</span>}
      {erro && <span id={idErro} className="campo__ajuda" style={{ color: "var(--cor-erro)" }}>{erro}</span>}
    </div>
  );
}
