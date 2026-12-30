import { Fragment } from "react";
import { transporAcorde } from "../../cifra/acordes";
import { blocos, gruposDoPar } from "../../cifra/blocos";

type Props = { texto: string; semitons: number; tomDestino: string };

/** Desenha a cifra: cada palavra é um `.pal` que não se parte, com o acorde por cima do seu trecho. */
export function Cifra({ texto, semitons, tomDestino }: Props) {
  const t = (a: string) => transporAcorde(a, semitons, tomDestino);
  const soAcordes = (acordes: string[]) => (
    <div className="so-acordes">
      {acordes.map((a, i) => <span key={i} className="ac">{t(a)}</span>)}
    </div>
  );
  return (
    <div className="cifra">
      {blocos(texto).map((b, i) => {
        if (b.tipo === "secao") {
          return (
            <Fragment key={i}>
              <p className="secao-cifra">{b.nome}</p>
              {b.acordes.length > 0 && soAcordes(b.acordes)}
            </Fragment>
          );
        }
        if (b.tipo === "acordes") return <Fragment key={i}>{soAcordes(b.acordes)}</Fragment>;
        if (b.tipo === "letra") return <div key={i} className="verso"><span className="tx">{b.texto}</span></div>;
        if (b.tipo === "par") {
          return (
            <div key={i} className="verso">
              {gruposDoPar(b.linhaAcordes, b.letra).map((g, j) => (
                <Fragment key={j}>
                  {j > 0 && " "}
                  <span className="pal">
                    {g.map((s, k) => (
                      <span key={k} className="seg">
                        <span className="ac">{s.acorde ? t(s.acorde) : " "}</span>
                        <span className="tx">{s.texto}</span>
                      </span>
                    ))}
                  </span>
                </Fragment>
              ))}
            </div>
          );
        }
        return null;
      })}
    </div>
  );
}
