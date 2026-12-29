import { useEffect, useRef } from "react";

/** Chama `aoEscapar` quando a tecla Escape é apertada, enquanto `ativo` for verdadeiro. */
export function useEscape(ativo: boolean, aoEscapar: () => void) {
  const ultimo = useRef(aoEscapar);
  useEffect(() => {
    ultimo.current = aoEscapar;
  });
  useEffect(() => {
    if (!ativo) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") ultimo.current();
    };
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [ativo]);
}
