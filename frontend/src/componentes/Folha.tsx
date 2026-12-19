import { useEffect, useId, useRef, type ReactNode } from "react";
import { useDevolverFoco } from "./useDevolverFoco";
import { useEscape } from "./useEscape";

/** Folha que sobe de baixo, para escolhas curtas sem trocar de tela. */
export function Folha({ titulo, aoFechar, children }: { titulo: string; aoFechar(): void; children: ReactNode }) {
  const id = useId();
  const caixa = useRef<HTMLDivElement>(null);
  useDevolverFoco();
  useEffect(() => {
    caixa.current?.querySelector<HTMLElement>("button, a, input, [tabindex]")?.focus();
  }, []);
  useEscape(true, aoFechar);

  return (
    <>
      <div className="veu veu--camada" data-testid="veu-folha" onClick={aoFechar} />
      <div ref={caixa} className="folha" role="dialog" aria-modal="true" aria-labelledby={id}>
        <div className="folha__alca" aria-hidden="true" />
        <h2 id={id} className="folha__titulo">{titulo}</h2>
        {children}
      </div>
    </>
  );
}
