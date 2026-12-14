import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

export type CurrentUser = {
  id: string;
  email: string;
  name: string;
};

/**
 * Usuário da requisição, a partir de um token com assinatura verificada.
 * Redireciona para /entrar quando não há sessão. `cache` evita verificar o
 * token mais de uma vez por requisição.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect("/entrar");

  const email = typeof claims.email === "string" ? claims.email : "";
  // user_metadata é editável pelo próprio usuário: serve para exibir, nunca para autorizar.
  const fullName = claims.user_metadata?.full_name;
  return {
    id: claims.sub,
    email,
    name: typeof fullName === "string" && fullName.trim() ? fullName.trim() : email.split("@")[0],
  };
});
