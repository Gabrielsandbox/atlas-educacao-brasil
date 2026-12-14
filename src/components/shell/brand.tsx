import { cn } from "@/lib/cn";

const GIZ = "#f3c64b";

/**
 * Marca da matricula.tech: o "m" em traço de giz e o ponto de ".tech".
 * O ponto é amarelo-giz sobre o verde e verde sobre fundo claro, onde o amarelo sumiria.
 */
export function BrandMark({ className, onLight = false }: { className?: string; onLight?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("size-6", className)} fill="none">
      <path d="M3.5 18v-7.25a3.25 3.25 0 0 1 6.5 0V18m0-7.25a3.25 3.25 0 0 1 6.5 0V18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="20.4" cy="16.9" r="1.7" fill={onLight ? "currentColor" : GIZ} />
    </svg>
  );
}

/** Marca com o nome. O nome é sempre em minúsculas, como o domínio. */
export function Brand({ className, onLight = false }: { className?: string; onLight?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-[1.15rem] font-semibold tracking-[-0.02em]", className)}>
      <BrandMark onLight={onLight} className={onLight ? "text-brand" : undefined} />
      <span>
        matricula<span className={onLight ? "text-brand" : "text-giz"}>.</span>tech
      </span>
    </span>
  );
}
