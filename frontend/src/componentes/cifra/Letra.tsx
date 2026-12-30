import { Fragment } from "react";
import { estrofes } from "../../cifra/blocos";

/** Só a letra, em estrofes, sem acordes e sem as seções que não têm letra. */
export function Letra({ texto }: { texto: string }) {
  return (
    <div className="letra">
      {estrofes(texto).map((e, i) => (
        <Fragment key={i}>
          {e.secao && <p className="secao-cifra">{e.secao}</p>}
          <p className="estrofe">
            {e.linhas.map((l, j) => (
              <span key={j}>{j > 0 && <br />}{l}</span>
            ))}
          </p>
        </Fragment>
      ))}
    </div>
  );
}
