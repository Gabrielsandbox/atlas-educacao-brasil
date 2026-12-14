"use client";

import { Menu, X } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { TOP_ICON } from "@/components/shell/top-actions";
import { cn } from "@/lib/cn";

/** Menu do celular: a mesma barra lateral, numa gaveta. Fecha ao navegar e com Esc. */
export function MobileDrawer({ children }: { children: React.ReactNode }) {
  const location = `${usePathname()}?${useSearchParams()}`;
  // Guarda em que endereço a gaveta foi aberta: ao navegar, o endereço muda e ela fecha sozinha.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === location;
  const setOpen = (value: boolean) => setOpenAt(value ? location : null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const layer = panel.current?.parentElement;
    const focusable = () => Array.from(layer?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") ?? []).filter((item) => item.tabIndex >= 0);
    panel.current?.querySelector<HTMLElement>("a, button")?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenAt(null);
        trigger.current?.focus();
        return;
      }
      // Tab dá a volta dentro da gaveta: o foco não escapa para a tela que está atrás.
      if (event.key !== "Tab") return;
      const items = focusable();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls="menu-principal"
        onClick={() => setOpen(true)}
        className={cn(TOP_ICON, "lg:hidden")}
      >
        <Menu aria-hidden strokeWidth={1.5} className="size-4" />
        <span className="sr-only">Abrir o menu</span>
      </button>

      {/* Num portal: a gaveta cobre a tela inteira, fora da barra que tem o botão. */}
      {open
        ? createPortal(
            <div className="fixed inset-0 z-40 lg:hidden">
              <button type="button" tabIndex={-1} aria-label="Fechar o menu" className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
              <div
                ref={panel}
                id="menu-principal"
                role="dialog"
                aria-modal="true"
                aria-label="Menu"
                className="relative flex h-full w-[280px] max-w-[85vw] flex-col overflow-x-hidden overflow-y-auto border-r border-line bg-paper"
              >
                {children}
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="absolute top-2 left-[calc(min(280px,85vw)+0.5rem)] flex size-11 items-center justify-center rounded-md bg-surface text-ink-2 hover:text-ink"
              >
                <X aria-hidden strokeWidth={1.5} className="size-4" />
                <span className="sr-only">Fechar o menu</span>
              </button>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

export function MobileDrawerFallback() {
  return (
    <span className={cn(TOP_ICON, "lg:hidden")}>
      <Menu aria-hidden strokeWidth={1.5} className="size-4" />
    </span>
  );
}
