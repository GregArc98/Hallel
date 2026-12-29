import type { Funcao } from "../api/cliente";
import { Icone } from "./Icone";

type Props = { legenda: string; funcoes: Funcao[]; marcadas: number[]; aoMudar(ids: number[]): void };

/** Chips de filtro do M3 sobre caixas de marcar de verdade (o rótulo é o nome da função). */
export function FiltroFuncoes({ legenda, funcoes, marcadas, aoMudar }: Props) {
  return (
    <fieldset className="filtros">
      <legend className="filtros__legenda">{legenda}</legend>
      <div className="filtros__lista">
        {funcoes.map((f) => (
          <label key={f.id} className="filtro">
            <input type="checkbox" className="filtro__caixa" checked={marcadas.includes(f.id)}
              onChange={(e) => {
                const novas = e.target.checked ? [...marcadas, f.id] : marcadas.filter((i) => i !== f.id);
                aoMudar(funcoes.filter((x) => novas.includes(x.id)).map((x) => x.id)); // na ordem da lista
              }} />
            <span className="filtro__marca"><Icone nome="check" tamanho={18} /></span>
            {f.nome}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
