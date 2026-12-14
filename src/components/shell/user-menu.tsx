"use client";

import { CreditCard, LogOut, School, UserRound } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { signOut } from "@/lib/actions/auth";

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? "?").slice(0, 2);
  return letters.toUpperCase();
}

const itemClass =
  "flex h-10 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-sm text-ink hover:bg-sunken";

export function UserMenu({ name, email }: { name: string; email: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Conta de ${name}`}
        onClick={() => setOpen((value) => !value)}
        className="flex size-10 items-center justify-center rounded-full bg-board text-sm font-semibold text-chalk hover:bg-board-2"
      >
        {initials(name)}
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute top-12 right-0 z-40 w-64 rounded-card border border-line bg-surface p-1.5 shadow-pop"
        >
          <div className="border-b border-line px-2.5 pt-1.5 pb-3">
            <p className="truncate font-medium text-ink">{name}</p>
            <p className="truncate text-sm text-ink-3">{email}</p>
          </div>
          <div className="pt-1.5">
            <Link href="/instituicao" role="menuitem" className={itemClass} onClick={() => setOpen(false)}>
              <School aria-hidden className="size-4 text-ink-3" />
              Instituição
            </Link>
            <Link href="/planos" role="menuitem" className={itemClass} onClick={() => setOpen(false)}>
              <CreditCard aria-hidden className="size-4 text-ink-3" />
              Planos
            </Link>
            <Link href="/conta" role="menuitem" className={itemClass} onClick={() => setOpen(false)}>
              <UserRound aria-hidden className="size-4 text-ink-3" />
              Conta
            </Link>
            <form action={signOut}>
              <button type="submit" role="menuitem" className={itemClass}>
                <LogOut aria-hidden className="size-4 text-ink-3" />
                Sair
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
