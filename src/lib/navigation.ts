/** Primeira tela de quem entrou: o campo de pergunta ao analista. */
export const HOME_PATH = "/assistente";

/**
 * Caminho interno seguro para redirecionar depois do login. Qualquer coisa que
 * não seja um caminho relativo do próprio site vira a tela inicial, para o parâmetro
 * `next` não servir de redirecionamento aberto.
 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || next === "/" || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return HOME_PATH;
  return next;
}
