"use client";

import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useSyncExternalStore } from "react";

import { RailTip } from "@/components/shell/nav";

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
      className="group relative mt-auto hidden h-10 items-center gap-3 rounded-control px-3 text-sm font-medium text-chalk-2 transition-colors hover:bg-board-2 hover:text-chalk lg:flex lg:rail:size-10 lg:rail:justify-center lg:rail:px-0"
    >
      {rail ? <PanelLeftOpen aria-hidden className="size-[18px] shrink-0" /> : <PanelLeftClose aria-hidden className="size-[18px] shrink-0" />}
      <span className="lg:rail:hidden">Recolher menu</span>
      <RailTip>{label}</RailTip>
    </button>
  );
}
