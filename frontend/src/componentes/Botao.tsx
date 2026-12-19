import type { ButtonHTMLAttributes } from "react";
import { Icone, type NomeIcone } from "./Icone";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: "primario" | "contorno" | "tonal" | "texto" | "perigo";
  icone?: NomeIcone;
  bloco?: boolean;
};

export function Botao({ variante = "primario", icone, bloco = false, className, type = "button", children, ...resto }: Props) {
  const classes = ["botao", variante !== "primario" && `botao--${variante}`, bloco && "botao--bloco", className]
    .filter(Boolean)
    .join(" ");
  return (
    <button type={type} className={classes} {...resto}>
      {icone && <Icone nome={icone} tamanho={20} />}
      {children}
    </button>
  );
}
