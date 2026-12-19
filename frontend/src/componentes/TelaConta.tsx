import type { ReactNode } from "react";

/** Moldura das telas sem sessão ou sem ministério: marca Hallel, título e conteúdo numa coluna estreita. */
export function TelaConta({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <main className="tela-conta">
      <p className="tela-conta__marca" aria-hidden="true">Hallel</p>
      <h1 className="tela-conta__titulo">{titulo}</h1>
      {children}
    </main>
  );
}
