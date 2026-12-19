import { useEffect, useId, useRef } from "react";
import { Botao } from "./Botao";
import { useDevolverFoco } from "./useDevolverFoco";
import { useEscape } from "./useEscape";

type Props = {
  titulo: string;
  texto: string;
  confirmar: string;
  aoConfirmar(): void;
  aoCancelar(): void;
  ocupado?: boolean;
};

/** Janela de confirmação para ações que não têm volta. O foco começa em Cancelar. */
export function Dialogo({ titulo, texto, confirmar, aoConfirmar, aoCancelar, ocupado = false }: Props) {
  const id = useId();
  const cancelar = useRef<HTMLButtonElement>(null);
  useDevolverFoco();
  useEffect(() => cancelar.current?.focus(), []);
  useEscape(true, aoCancelar);

  return (
    <>
      <div className="veu veu--camada" onClick={aoCancelar} />
      <div className="dialogo" role="alertdialog" aria-modal="true" aria-labelledby={`${id}-t`} aria-describedby={`${id}-d`}>
        <h2 id={`${id}-t`} className="dialogo__titulo">{titulo}</h2>
        <p id={`${id}-d`} className="dialogo__texto">{texto}</p>
        <div className="dialogo__acoes">
          <Botao ref={cancelar} variante="texto" onClick={aoCancelar}>Cancelar</Botao>
          <Botao variante="perigo" className="botao--sem-borda" disabled={ocupado} onClick={aoConfirmar}>{confirmar}</Botao>
        </div>
      </div>
    </>
  );
}
