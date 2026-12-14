/**
 * Caminho interno seguro para redirecionar depois do login. Qualquer coisa que
 * não seja um caminho relativo do próprio site vira "/", para o parâmetro
 * `next` não servir de redirecionamento aberto.
 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return "/";
  return next;
}
