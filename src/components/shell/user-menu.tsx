"use client";

import { Gauge, LogOut, School, UserRound } from "lucide-react";
import Link from "next/link";

import { RailTip } from "@/components/shell/nav";
import { MENU_ITEM, MENU_PANEL, usePopover } from "@/components/shell/use-popover";
import { signOut } from "@/lib/actions/auth";
import { cn } from "@/lib/cn";

/** Círculo da conta, igual com ou sem o nome carregado. */
export function Avatar() {
  return (
    <span aria-hidden className="flex size-[18px] shrink-0 items-center justify-center rounded-full bg-brand-strong text-paper">
      <UserRound strokeWidth={2.25} className="size-3" />
    </span>
  );
}

/** A conta, no pé do menu lateral: o nome abre a ficha, o uso do assistente, a conta e a saída. */
export function UserMenu({ name, email }: { name: string; email: string }) {
  const { open, setOpen, root, trigger, panel } = usePopover();
  const close = () => setOpen(false);

  return (
    <div ref={root} className="relative min-w-0 flex-1 lg:rail:flex-none">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Conta de ${name}`}
        onClick={() => setOpen((value) => !value)}
        className="group relative -mx-2 flex h-8 max-w-full items-center gap-2.5 rounded-md px-2 text-sm text-chalk transition-colors hover:bg-board-2 pointer-coarse:h-11 lg:rail:mx-0 lg:rail:size-9 lg:rail:justify-center lg:rail:px-0"
      >
        <Avatar />
        {/* No pé do menu vai só o primeiro nome; o nome inteiro e o e-mail estão no painel. */}
        <span className="truncate lg:rail:hidden">{name.split(" ")[0]}</span>
        {open ? null : <RailTip>{name}</RailTip>}
      </button>

      {open ? (
        <div ref={panel} role="menu" aria-label="Conta" className={cn(MENU_PANEL, "bottom-full left-0 mb-2 w-64 lg:rail:bottom-0 lg:rail:left-full lg:rail:mb-0 lg:rail:ml-2")}>
          <div className="border-b border-line px-2.5 pt-1.5 pb-2.5">
            <p className="truncate text-sm font-medium text-ink">{name}</p>
            <p className="truncate text-xs text-ink-3">{email}</p>
          </div>
          <div className="pt-1.5">
            <Link href="/instituicao" role="menuitem" className={MENU_ITEM} onClick={close}>
              <School aria-hidden strokeWidth={1.5} className="size-4 text-ink-3" />
              Ficha da instituição
            </Link>
            <Link href="/conta" role="menuitem" className={MENU_ITEM} onClick={close}>
              <Gauge aria-hidden strokeWidth={1.5} className="size-4 text-ink-3" />
              Conta e uso do assistente
            </Link>
            <form action={signOut}>
              <button type="submit" role="menuitem" className={MENU_ITEM}>
                <LogOut aria-hidden strokeWidth={1.5} className="size-4 text-ink-3" />
                Sair
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
