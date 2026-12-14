"use client";

import { PanelLeft } from "lucide-react";
import { useSyncExternalStore } from "react";

import { RailTip } from "@/components/shell/nav";
import { Tip } from "@/components/ui/tip";

// O menu recolhido é um atributo no <html> (data-sidebar="rail"), lido pelo CSS
// com a variante `rail:`. Um script no layout raiz repõe o atributo antes da
// primeira pintura, então a página não pisca aberta para depois fechar.

export const SIDEBAR_KEY = "sidebar";
const CHANGE = "sidebar-change";

const isRail = () => document.documentElement.dataset.sidebar === "rail";

function subscribe(notify: () => void) {
  window.addEventListener(CHANGE, notify);
  return () => window.removeEventListener(CHANGE, notify);
}

export function SidebarToggle() {
  const rail = useSyncExternalStore(subscribe, isRail, () => false);
  const label = rail ? "Abrir o menu" : "Recolher o menu";

  function toggle() {
    const next = !isRail();
    if (next) document.documentElement.dataset.sidebar = "rail";
    else delete document.documentElement.dataset.sidebar;
    try {
      window.localStorage.setItem(SIDEBAR_KEY, next ? "rail" : "full");
    } catch {
      // Sem armazenamento (modo privado), a escolha vale só para esta visita.
    }
    window.dispatchEvent(new Event(CHANGE));
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-expanded={!rail}
      aria-controls="menu-lateral"
      aria-label={label}
      className="group relative hidden size-8 shrink-0 items-center justify-center rounded-md text-chalk-2 transition-colors hover:bg-board-2 hover:text-chalk lg:flex lg:rail:size-9"
    >
      <PanelLeft aria-hidden strokeWidth={1.5} className="size-4" />
      <Tip className="lg:rail:hidden">{label}</Tip>
      <RailTip>{label}</RailTip>
    </button>
  );
}
