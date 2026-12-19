import type { ReactNode } from "react";

/**
 * Moldura das telas sem sessão ou sem ministério: fundo no verde-escuro da igreja,
 * marca e título em branco no centro, e o conteúdo num cartão claro.
 */
export function TelaConta({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="tela-conta">
      <header className="tela-conta__topo">
        <p className="tela-conta__marca" aria-hidden="true">Hallel</p>
        <h1 className="tela-conta__titulo">{titulo}</h1>
      </header>
      <main className="tela-conta__cartao">{children}</main>
    </div>
  );
}
