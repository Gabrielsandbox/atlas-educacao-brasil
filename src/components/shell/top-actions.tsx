"use client";

import { Bookmark, CreditCard, Menu, MessagesSquare, School, UserRound, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { MENU_ITEM, MENU_PANEL, usePopover } from "@/components/shell/use-popover";
import { Tip } from "@/components/ui/tip";
import { cn } from "@/lib/cn";

/** Botão quadrado só com ícone, do canto superior direito. */
export const TOP_ICON = "group relative flex size-8 shrink-0 items-center justify-center rounded-md text-ink-2 transition-colors hover:bg-surface hover:text-ink pointer-coarse:size-11";

const PLACES: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/conversas", label: "Conversas", icon: MessagesSquare },
  { href: "/salvos", label: "Salvos", icon: Bookmark },
  { href: "/planos", label: "Planos", icon: CreditCard },
  { href: "/conta", label: "Conta", icon: UserRound },
];

/** Os dois ícones do canto: a ficha da instituição e o menu com o que é da conta. Só no desktop; no celular o menu é a gaveta. */
export function TopActions() {
  const { open, setOpen, root, trigger, panel } = usePopover();
  return (
    <>
      <Link href="/instituicao" aria-label="Abrir a ficha da instituição" className={TOP_ICON}>
        <School aria-hidden strokeWidth={1.5} className="size-4" />
        <Tip place="bottom-end">Abrir a ficha da instituição</Tip>
      </Link>
      <div ref={root} className="relative hidden lg:block">
        <button
          ref={trigger}
          type="button"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label="Abrir o menu"
          onClick={() => setOpen((value) => !value)}
          className={cn(TOP_ICON, open && "bg-surface text-ink")}
        >
          <Menu aria-hidden strokeWidth={1.5} className="size-4" />
          {open ? null : <Tip place="bottom-end">Abrir o menu</Tip>}
        </button>
        {open ? (
          <div ref={panel} role="menu" aria-label="Menu" className={cn(MENU_PANEL, "top-full right-0 mt-1")}>
            {PLACES.map((place) => {
              const Icon = place.icon;
              return (
                <Link key={place.href} href={place.href} role="menuitem" onClick={() => setOpen(false)} className={MENU_ITEM}>
                  <Icon aria-hidden strokeWidth={1.5} className="size-4 shrink-0 text-ink-3" />
                  {place.label}
                </Link>
              );
            })}
          </div>
        ) : null}
      </div>
    </>
  );
}
