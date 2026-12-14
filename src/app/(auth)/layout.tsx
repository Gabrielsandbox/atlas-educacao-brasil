import { Brand } from "@/components/shell/brand";

/** Traço de giz: duas curvas que se cruzam. Só ilustração, sem dado. */
function ChalkSketch() {
  return (
    <svg viewBox="0 0 420 220" aria-hidden className="w-full max-w-md" fill="none" strokeLinecap="round">
      <path d="M12 8v196h396" stroke="#a9c2ba" strokeWidth="1.5" opacity="0.6" />
      <path d="M12 60c70 4 120 10 180 40s120 70 216 78" stroke="#eef4f1" strokeWidth="2.5" opacity="0.85" />
      <path d="M12 188c80-6 130-22 190-64s120-84 206-98" stroke="#f3c64b" strokeWidth="2.5" />
      <circle cx="214" cy="112" r="5" fill="#0d3a32" stroke="#f3c64b" strokeWidth="2" />
    </svg>
  );
}

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="hidden flex-col justify-between bg-board p-12 text-chalk lg:flex">
        <Brand />
        <div>
          <ChalkSketch />
          <p className="mt-10 max-w-md font-serif text-[2rem] leading-[1.15] font-medium">
            As notícias e os números da educação brasileira, no mesmo lugar.
          </p>
          <p className="mt-4 max-w-md text-chalk-2">
            Matrículas, qualidade e financiamento da creche à pós-graduação, com a fonte de cada número.
          </p>
        </div>
        <p className="text-sm text-chalk-2">Dados do INEP, MEC, FNDE e IBGE.</p>
      </aside>

      <main className="flex flex-col items-center justify-center bg-surface px-6 py-12">
        <div className="w-full max-w-sm">
          <Brand className="mb-10 text-ink lg:hidden [&>svg]:text-brand" />
          {children}
        </div>
      </main>
    </div>
  );
}
