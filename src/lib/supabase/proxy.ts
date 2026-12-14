import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/env";
import { HOME_PATH } from "@/lib/navigation";

/** Rotas abertas a quem não entrou. Todo o resto exige sessão. A landing ("/") também é aberta. */
const PUBLIC_PATHS = [
  "/entrar",
  "/criar-conta",
  "/recuperar-senha",
  "/auth",
  // API de ingestão: quem chama é o sistema da escola, com a chave da integração, sem sessão.
  "/api/v1",
  // Ícone e imagem de compartilhamento: quem pede é o navegador e os robôs das redes, sem sessão.
  "/apple-icon",
  "/opengraph-image",
];
/** Rotas que não fazem sentido para quem já entrou. */
const SIGNED_OUT_ONLY = ["/entrar", "/criar-conta", "/recuperar-senha"];
/** Para onde vai quem já entrou. Sem ficha, ela leva ao formulário da instituição. */
const HOME = HOME_PATH;

function matches(pathname: string, paths: string[]): boolean {
  return paths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

/**
 * Renova o token da sessão e faz o redirecionamento otimista de quem não tem
 * sessão. A checagem que vale fica em `getCurrentUser` e no RLS do banco.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // getClaims() verifica a assinatura do token. Não troque por getSession().
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);
  const { pathname } = request.nextUrl;

  const redirectTo = (path: string, next?: string) => {
    const url = request.nextUrl.clone();
    url.pathname = path;
    url.search = next ? `?next=${encodeURIComponent(next)}` : "";
    const redirect = NextResponse.redirect(url);
    // Leva junto os cookies renovados, senão a sessão se perde no redirecionamento.
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  };

  if (!signedIn && pathname !== "/" && !matches(pathname, PUBLIC_PATHS)) {
    return redirectTo("/entrar", pathname + request.nextUrl.search);
  }
  if (signedIn && (pathname === "/" || matches(pathname, SIGNED_OUT_ONLY))) {
    return redirectTo(HOME);
  }
  return response;
}
