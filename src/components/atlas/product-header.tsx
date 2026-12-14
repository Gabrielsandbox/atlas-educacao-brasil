import { Link } from "@tanstack/react-router";
import { UserButton } from "@/lib/auth/gates";
import { Mark } from "@/components/site/site-header";

const functions = [
  { id: "feed", to: "/feed", label: "Feed" },
  { id: "mercado", to: "/atlas", label: "Mercado" },
] as const;

export function ProductHeader({ current }: { current: "feed" | "mercado" }) {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur-md">
      <div className="flex h-14 items-center justify-between gap-3 px-4 md:px-6">
        <div className="flex items-center gap-4">
          <Mark />
          <nav className="flex items-center gap-1" aria-label="Funções">
            {functions.map((item) => {
              const on = item.id === current;
              return (
                <Link
                  key={item.id}
                  to={item.to}
                  aria-current={on ? "page" : undefined}
                  className={
                    "flex min-h-11 items-center border-b-2 px-2 text-sm " +
                    (on ? "border-accent text-fg" : "border-transparent text-muted hover:text-fg")
                  }
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/planos" className="hidden text-sm text-muted hover:text-fg sm:inline">
            Planos
          </Link>
          <UserButton />
        </div>
      </div>
    </header>
  );
}
