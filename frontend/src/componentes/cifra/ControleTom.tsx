import { transporTom } from "../../cifra/acordes";
import { Icone } from "../Icone";

type Props = {
  tomOriginal: string;
  /** De 0 a 11. */
  semitons: number;
  aoMudar(semitons: number): void;
  aba: "cifra" | "letra";
};

/** O − e o + mudam o tom de meio em meio tom; o tom atual fica no centro, em vermelho. */
export function ControleTom({ tomOriginal, semitons, aoMudar, aba }: Props) {
  const mudar = (passo: number) => aoMudar((((semitons + passo) % 12) + 12) % 12);
  const nota =
    semitons !== 0
      ? `Original em ${tomOriginal}`
      : aba === "letra"
        ? "Tom original. Na letra, o − e + mudam o áudio."
        : "Tom original. Mudar aqui vale só para você.";
  return (
    <>
      <div className="tom-controle">
        <button type="button" className="botao-icone botao-tom" aria-label="Meio tom abaixo" onClick={() => mudar(-1)}>
          <Icone nome="remove" />
        </button>
        <div className="tom-controle__centro" aria-live="polite">
          <span className="tom-controle__rotulo">Tom</span>{" "}
          <span className="tom-grande">{transporTom(tomOriginal, semitons)}</span>
        </div>
        <button type="button" className="botao-icone botao-tom" aria-label="Meio tom acima" onClick={() => mudar(1)}>
          <Icone nome="add" />
        </button>
      </div>
      <p className="tom-nota" aria-live="polite">{nota}</p>
      {semitons !== 0 && (
        <button type="button" className="botao botao--texto voltar-original" onClick={() => aoMudar(0)}>
          Voltar ao original
        </button>
      )}
    </>
  );
}
