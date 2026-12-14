import { Link } from "@tanstack/react-router";
import { SignedIn, SignedOut, UserButton } from "@/lib/auth/gates";

export function Mark({ className = "" }: { className?: string }) {
  return (
    <Link to="/" className={"flex items-center gap-2 " + className}>
      <span className="grid size-8 place-items-center rounded-md bg-accent text-sm font-semibold text-bg">A</span>
      <span className="text-sm font-semibold tracking-tight">Atlas</span>
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Mark />
        <nav className="hidden items-center gap-1 text-sm md:flex" aria-label="Site">
          <a href="/#leitura" className="flex min-h-11 items-center px-3 text-muted hover:text-fg">
            Leitura
          </a>
          <Link to="/planos" className="flex min-h-11 items-center px-3 text-muted hover:text-fg">
            Planos
          </Link>
        </nav>
        <div className="flex items-center gap-1">
          <Link to="/planos" className="flex min-h-11 items-center px-2 text-sm text-muted hover:text-fg md:hidden">
            Planos
          </Link>
          <SignedOut>
            <Link to="/login" search={{ modo: "entrar" }} className="flex min-h-11 items-center px-3 text-sm text-fg">
              Entrar
            </Link>
            <Link
              to="/login"
              search={{ modo: "criar" }}
              className="flex min-h-11 items-center rounded-full bg-fg px-4 text-sm font-medium text-bg"
            >
              Criar conta
            </Link>
          </SignedOut>
          <SignedIn>
            <Link to="/chat" search={{ t: undefined, q: undefined }} className="flex min-h-11 items-center rounded-full bg-fg px-4 text-sm font-medium text-bg">
              Abrir
            </Link>
            <UserButton />
          </SignedIn>
        </div>
      </div>
    </header>
  );
}
