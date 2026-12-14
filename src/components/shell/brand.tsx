import { cn } from "@/lib/cn";

/** Marca do Atlas: o losango do protótipo, agora como paralelo e meridiano. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("size-6", className)} fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M12 2.5 21.5 12 12 21.5 2.5 12Z" strokeLinejoin="round" />
      <path d="M12 2.5v19M2.5 12h19" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
}

export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-serif text-xl font-medium tracking-tight", className)}>
      <BrandMark className="text-giz" />
      Atlas Educação
    </span>
  );
}
