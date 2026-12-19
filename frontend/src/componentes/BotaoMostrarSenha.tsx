import { Icone } from "./Icone";

/** Botão de ícone que fica dentro do campo de senha (prop `acao` do Campo). */
export function BotaoMostrarSenha({ mostrando, aoAlternar }: { mostrando: boolean; aoAlternar(): void }) {
  return (
    <button type="button" className="botao-icone" aria-label="Mostrar senha" aria-pressed={mostrando} onClick={aoAlternar}>
      <Icone nome={mostrando ? "visibility_off" : "visibility"} />
    </button>
  );
}
