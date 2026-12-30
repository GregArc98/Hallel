import { api } from "./cliente";

export type MusicaResumo = { id: number; titulo: string; artista: string | null; tom_original: string };
/** `cifra` vem no formato do Word: acordes na linha de cima, letra embaixo. */
export type Musica = MusicaResumo & { cifra: string };
export type DadosMusica = { titulo: string; artista: string | null; tom: string; cifra: string };
export type FalhaImportacao = {
  nome: string;
  motivo: string;
  titulo: string;
  artista: string | null;
  tom: string | null;
  cifra: string | null;
};
/** `ignoradas`: nomes das cópias repetidas (mesmo título e tom) que não foram lidas de novo. */
export type ResultadoImportacao = { salvas: MusicaResumo[]; falhas: FalhaImportacao[]; ignoradas: string[] };

export const listarMusicas = (mid: number) => api<MusicaResumo[]>(`/ministerios/${mid}/musicas`);
export const obterMusica = (id: number) => api<Musica>(`/musicas/${id}`);
export const criarMusica = (mid: number, dados: DadosMusica) =>
  api<Musica>(`/ministerios/${mid}/musicas`, { metodo: "POST", corpo: dados });
export const salvarMusica = (id: number, dados: DadosMusica) => api<Musica>(`/musicas/${id}`, { metodo: "PUT", corpo: dados });
export const excluirMusica = (id: number) => api<void>(`/musicas/${id}`, { metodo: "DELETE" });

function lerEmBase64(arquivo: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onerror = () => reject(leitor.error);
    leitor.onload = () => resolve(String(leitor.result).replace(/^data:[^,]*,/, ""));
    leitor.readAsDataURL(arquivo);
  });
}

export async function importar(mid: number, arquivos: File[]) {
  const lidos = await Promise.all(arquivos.map(async (a) => ({ nome: a.name, conteudo_base64: await lerEmBase64(a) })));
  return api<ResultadoImportacao>(`/ministerios/${mid}/musicas/importar`, { metodo: "POST", corpo: { arquivos: lidos } });
}
