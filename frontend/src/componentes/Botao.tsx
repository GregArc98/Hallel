import type { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: "primario" | "secundario";
  bloco?: boolean;
};

export function Botao({ variante = "primario", bloco = false, className, type = "button", ...resto }: Props) {
  const classes = ["botao", variante === "secundario" && "botao--secundario", bloco && "botao--bloco", className]
    .filter(Boolean)
    .join(" ");
  return <button type={type} className={classes} {...resto} />;
}
