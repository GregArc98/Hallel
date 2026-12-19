import "@fontsource/outfit/700.css";

const ALTURAS = [0.62, 0.74, 0.68, 0.8]; // os dois pares de "l" sobem como um equalizador

/** Logotipo do Hallel: "hallel" em que os "l" são barras de volume; a última tem o vermelho do tom. */
export function Marca({ tamanho = 64 }: { tamanho?: number }) {
  const barra = (i: number) => (
    <span key={i} className={i === 3 ? "marca__barra marca__barra--tom" : "marca__barra"} style={{ height: `${ALTURAS[i]}em` }} />
  );
  return (
    <span className="marca" role="img" aria-label="Hallel" style={{ fontSize: tamanho }}>
      <span aria-hidden="true">ha</span>{barra(0)}{barra(1)}<span aria-hidden="true">e</span>{barra(2)}{barra(3)}
    </span>
  );
}
