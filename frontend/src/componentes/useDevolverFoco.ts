import { useEffect } from "react";

/**
 * Guarda quem tinha o foco quando a camada abriu e devolve o foco a ele quando ela fecha,
 * se ele ainda estiver na página. Chamar antes de qualquer efeito que mova o foco para dentro.
 */
export function useDevolverFoco() {
  useEffect(() => {
    const anterior = document.activeElement;
    return () => {
      if (anterior instanceof HTMLElement && anterior.isConnected) anterior.focus();
    };
  }, []);
}
