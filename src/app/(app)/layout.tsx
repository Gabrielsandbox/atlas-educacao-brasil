import { PenLine } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { Ask } from "@/components/escola/ask";
import { Brand } from "@/components/shell/brand";
import {
  MobileDrawer,
  MobileDrawerFallback,
} from "@/components/shell/mobile-drawer";
import {
  SidebarNav,
  SidebarNavView,
  ThreadLinks,
} from "@/components/shell/nav";
import { SpineBand } from "@/components/shell/spine-band";
import { CommandPalette } from "@/components/shell/command-palette";
import { UserMenu } from "@/components/shell/user-menu";
import { getCurrentUser } from "@/lib/auth";
import { getMemory, getSchool, getThreads } from "@/lib/data/school";
import { spineLine } from "@/lib/escola/lugar";

async function CurrentUserMenu() {
  const user = await getCurrentUser();
  return <UserMenu name={user.name} email={user.email} />;
}

/** O que o assistente já sabe da escola e as conversas recentes. */
async function SidebarHistory() {
  const [memory, threads] = await Promise.all([getMemory(), getThreads()]);
  return (
    <div className="flex flex-col gap-5">
      {memory.turns > 0 &&
      memory.facts.length + memory.priorities.length > 0 ? (
        <section aria-labelledby="dossie">
          <h2 id="dossie" className="px-3 text-sm font-semibold text-chalk">
            Dossiê
          </h2>
          <ul className="mt-1 flex flex-col gap-1 px-3 text-sm text-chalk-2">
            {memory.facts.slice(0, 4).map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
            {memory.priorities.slice(0, 2).map((priority) => (
              <li key={priority} className="text-chalk">
                {priority}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section aria-labelledby="conversas">
        <h2 id="conversas" className="px-3 text-sm font-semibold text-chalk">
          Conversas
        </h2>
        <div className="mt-1">
          {threads.length === 0 ? (
            <p className="px-3 text-sm text-chalk-2">
              As suas perguntas ficam aqui.
            </p>
          ) : (
            <ThreadLinks threads={threads} />
          )}
        </div>
      </section>
    </div>
  );
}

/** Conteúdo da barra lateral, usado no desktop e na gaveta do celular. */
function SidebarContent() {
  return (
    <>
      <Link
        href="/hoje"
        className="self-start px-2 text-chalk"
        aria-label="matricula.tech, ir para a tela de hoje"
      >
        <Brand />
      </Link>
      <Link
        href="/assistente"
        className="flex h-10 items-center gap-2 rounded-control border border-board-line px-3 text-[15px] font-medium text-chalk hover:bg-board-2"
      >
        <PenLine aria-hidden className="size-[18px] text-giz" />
        Nova conversa
      </Link>
      {/* usePathname só resolve na requisição: o esqueleto mostra a navegação sem item marcado. */}
      <Suspense fallback={<SidebarNavView pathname={null} />}>
        <SidebarNav />
      </Suspense>
      <Suspense fallback={null}>
        <SidebarHistory />
      </Suspense>
    </>
  );
}

/** Uma frase com a leitura do lugar, presente em todas as telas: é o fio que liga as funções. */
async function SchoolSpine() {
  const school = await getSchool();
  if (!school) return null;
  const line = spineLine(school.place);
  return (
    <SpineBand>
      <div className="border-b border-line bg-surface px-5 py-2.5 lg:px-10">
        <p className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-2">
          <span>
            <span className="font-medium text-ink">
              {school.profile.institutionName}.
            </span>{" "}
            {line}
          </span>
          <Ask q={`Na minha escola, ${line} O que eu faço com isso?`}>
            Perguntar
          </Ask>
        </p>
      </div>
    </SpineBand>
  );
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      <aside className="scroll-board sticky top-0 hidden h-dvh flex-col gap-6 overflow-y-auto bg-board px-4 py-6 *:shrink-0 lg:flex">
        <SidebarContent />
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-surface/95 px-5 backdrop-blur lg:px-10">
          <Suspense fallback={<MobileDrawerFallback />}>
            <MobileDrawer>
              <SidebarContent />
            </MobileDrawer>
          </Suspense>
          <CommandPalette />
          <div className="ml-auto shrink-0">
            <Suspense
              fallback={<div className="skeleton size-10 rounded-full" />}
            >
              <CurrentUserMenu />
            </Suspense>
          </div>
        </header>

        <Suspense fallback={null}>
          <SchoolSpine />
        </Suspense>

        <main className="mx-auto w-full max-w-[1240px] flex-1 px-5 pt-8 pb-16 lg:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}
