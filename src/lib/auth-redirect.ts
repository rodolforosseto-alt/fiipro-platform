/** Para onde voltar depois do login. Aceita só caminhos internos (evita mandar para outro site). */
export function caminhoSeguro(destino: string | null | undefined): string {
  if (!destino || !destino.startsWith("/") || destino.startsWith("//") || destino.startsWith("/\\")) {
    return "/meus-fundos";
  }
  return destino;
}
