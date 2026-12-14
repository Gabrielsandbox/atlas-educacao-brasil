"use client";

import { Button } from "@/components/ui/button";

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="rounded-card border border-line bg-surface px-6 py-12 text-center">
      <h1 className="font-serif text-2xl font-medium text-ink">Não foi possível carregar esta página</h1>
      <p className="mx-auto mt-2 max-w-md text-ink-2">
        A leitura dos dados falhou. Tente de novo; se continuar, o banco de dados pode estar fora do ar.
      </p>
      <Button className="mt-6" onClick={reset}>
        Tentar de novo
      </Button>
    </div>
  );
}
