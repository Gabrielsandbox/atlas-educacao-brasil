import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

export function Ask({ q, children }: { q: string; children: ReactNode }) {
  return (
    <Link to="/chat" search={{ t: undefined, q }} className="text-sm text-accent">
      {children}
    </Link>
  );
}
