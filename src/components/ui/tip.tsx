import { cn } from "@/lib/cn";

const PLACE = {
  /** Abaixo do botão, centrada. */
  bottom: "top-full left-1/2 mt-2 -translate-x-1/2",
  /** Abaixo do botão, encostada na borda direita: para botões colados no canto da tela. */
  "bottom-end": "top-full right-0 mt-2",
  /** Acima do botão, encostada na borda direita. */
  "top-end": "bottom-full right-0 mb-2",
  /** Acima do botão, encostada na borda esquerda. */
  "top-start": "bottom-full left-0 mb-2",
} as const;

/**
 * Dica de um botão que só tem ícone. Aparece com o mouse e com o foco do
 * teclado, depois de um instante. O botão precisa ter as classes `group` e
 * `relative`, e o nome dele continua no `aria-label`: a dica é só para os olhos.
 */
export function Tip({ children, place = "bottom", shortcut, className }: { children: React.ReactNode; place?: keyof typeof PLACE; shortcut?: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "pointer-events-none absolute z-50 flex items-center gap-1.5 rounded-md bg-ink px-2 py-1 text-xs font-medium whitespace-nowrap text-paper opacity-0 shadow-lift transition-opacity delay-300 duration-150",
        "group-hover:opacity-100 group-focus-visible:opacity-100 group-disabled:hidden pointer-coarse:hidden",
        PLACE[place],
        className,
      )}
    >
      {children}
      {shortcut ? <kbd className="font-sans text-paper/60">{shortcut}</kbd> : null}
    </span>
  );
}
