import Link from "next/link";

import { buttonClass } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <h1 className="font-serif text-4xl font-medium text-ink">Página não encontrada</h1>
      <p className="mt-3 max-w-md text-ink-2">O endereço pode ter mudado ou nunca ter existido.</p>
      <Link href="/" className={buttonClass("primary", "mt-6")}>
        Ir para o início
      </Link>
    </main>
  );
}
