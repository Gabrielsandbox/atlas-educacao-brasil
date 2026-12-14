import "server-only";

import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";

import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/env";

/** Cliente para Server Components, Server Actions e Route Handlers. Um por requisição. */
export async function createClient() {
  const cookieStore = await cookies();
  // O cliente compara a validade do token com a hora atual. Com Partial
  // Prefetching os cookies resolvem também no pré-render de prefetch, então é
  // preciso dizer ao Next que daqui em diante só vale em tempo de requisição.
  await io();

  return createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Components não podem gravar cookies. O proxy renova a sessão
          // a cada requisição, então ignorar aqui é seguro.
        }
      },
    },
  });
}
