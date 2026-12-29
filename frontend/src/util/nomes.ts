/** Primeira letra do primeiro e do último nome, em maiúsculas ("Ana Beatriz Souza" → "AS"). */
export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "";
  const ultima = partes.length > 1 ? partes[partes.length - 1] : "";
  return (partes[0].charAt(0) + ultima.charAt(0)).toUpperCase();
}

/** Primeiro nome ("Ana Beatriz Souza" → "Ana"). */
export function primeiroNome(nome: string): string {
  return nome.trim().split(/\s+/)[0] ?? "";
}
