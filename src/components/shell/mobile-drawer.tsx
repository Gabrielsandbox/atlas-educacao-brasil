"use client";

import { Menu, X } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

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
    panel.current?.querySelector<HTMLElement>("a, button")?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenAt(null);
        trigger.current?.focus();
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
        className="flex size-10 shrink-0 items-center justify-center rounded-control text-ink hover:bg-sunken lg:hidden"
      >
        <Menu aria-hidden className="size-5" />
        <span className="sr-only">Abrir o menu</span>
      </button>

      {/* Fora do cabeçalho: o desfoque dele prenderia a gaveta dentro da faixa. */}
      {open
        ? createPortal(
            <div className="fixed inset-0 z-40 lg:hidden">
              <button
                type="button"
                aria-label="Fechar o menu"
                className="absolute inset-0 bg-ink/50"
                onClick={() => setOpen(false)}
              />
              <div
                ref={panel}
                id="menu-principal"
                role="dialog"
                aria-modal="true"
                aria-label="Menu"
                className="relative flex h-full w-72 max-w-[85vw] flex-col gap-6 overflow-y-auto bg-board px-4 py-5"
              >
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="absolute top-4 right-3 flex size-10 items-center justify-center rounded-control text-chalk-2 hover:bg-board-2 hover:text-chalk"
                >
                  <X aria-hidden className="size-5" />
                  <span className="sr-only">Fechar o menu</span>
                </button>
                {children}
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

export function MobileDrawerFallback() {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center text-ink lg:hidden">
      <Menu aria-hidden className="size-5" />
    </span>
  );
}
