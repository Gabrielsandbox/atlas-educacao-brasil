import { cn } from "@/lib/cn";

/**
 * Símbolo da matricula.tech: o "m" em traço e o ponto de ".tech".
 * O traço herda a cor do texto; o ponto é sempre a cor de destaque.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("size-6", className)} fill="none">
      <path d="M3.5 18v-7.25a3.25 3.25 0 0 1 6.5 0V18m0-7.25a3.25 3.25 0 0 1 6.5 0V18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="20.4" cy="16.9" r="1.7" fill="var(--color-brand-strong)" />
    </svg>
  );
}

/** O nome, sem símbolo. Sempre em minúsculas, como o domínio. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("text-[1.3rem] leading-none font-normal tracking-[-0.04em]", className)}>
      matricula<span className="text-brand-strong">.</span>tech
    </span>
  );
}

/** Símbolo e nome juntos, para as telas fora do app (entrada, ficha, landing). */
export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <BrandMark />
      <Wordmark className="text-[1.15rem]" />
    </span>
  );
}
