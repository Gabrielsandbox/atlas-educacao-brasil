"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Estado de um menu suspenso: abre no botão, fecha com Esc, com clique fora
 * ou quando o foco sai dele, e anda entre os itens pelas setas. Quem usa põe
 * `root` no elemento que envolve o botão e o painel, `trigger` no botão e
 * `panel` no painel.
 */
export function usePopover<Root extends HTMLElement = HTMLDivElement>() {
  const [open, setOpen] = useState(false);
  const root = useRef<Root>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const items = () => Array.from(panel.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    items()[0]?.focus();

    function onPointerDown(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
        return;
      }
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      const list = items();
      if (list.length === 0) return;
      event.preventDefault();
      const at = list.indexOf(document.activeElement as HTMLElement);
      const step = event.key === "ArrowDown" ? 1 : -1;
      list[(at + step + list.length) % list.length].focus();
    }
    // Tab leva o foco para fora do menu: ele fecha, em vez de ficar aberto atrás do foco.
    function onFocusIn(event: FocusEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("focusin", onFocusIn);
    };
  }, [open]);

  return { open, setOpen, root, trigger, panel };
}

/** Painel de menu suspenso: a mesma superfície em todos os menus do app. */
export const MENU_PANEL = "pop-in absolute z-40 w-60 rounded-xl border border-line bg-surface p-1.5 shadow-pop";

/** Item de menu, link ou botão. */
export const MENU_ITEM =
  "flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-sm text-ink outline-none transition-colors hover:bg-sunken focus-visible:bg-sunken pointer-coarse:h-11";
