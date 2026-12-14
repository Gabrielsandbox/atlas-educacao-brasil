"use client";

import { Search } from "lucide-react";
import { useEffect, useRef } from "react";

/** Busca global. A barra "/" leva o foco ao campo, fora de outros campos de texto. */
export function SearchBox() {
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing = target?.closest("input, textarea, select, [contenteditable=true]");
      if (event.key === "/" && !typing && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        input.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <form action="/busca" role="search" className="relative w-full max-w-md">
      <label htmlFor="busca" className="sr-only">
        Buscar notícias e indicadores
      </label>
      <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-3" />
      <input
        ref={input}
        id="busca"
        name="q"
        type="search"
        required
        placeholder="Buscar notícias e indicadores"
        className="h-10 w-full rounded-control border border-line bg-paper pr-10 pl-9 text-sm text-ink placeholder:text-ink-3 hover:border-line-strong focus-visible:bg-surface focus-visible:outline-offset-0"
      />
      <kbd
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-2.5 hidden h-5 min-w-5 -translate-y-1/2 items-center justify-center rounded border border-line-strong bg-surface px-1 font-sans text-xs text-ink-3 sm:flex"
      >
        /
      </kbd>
    </form>
  );
}
