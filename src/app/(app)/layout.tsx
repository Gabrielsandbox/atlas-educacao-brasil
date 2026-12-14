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
  RailTip,
  SidebarNav,
  SidebarNavView,
  ThreadLinks,
} from "@/components/shell/nav";
import { SidebarToggle } from "@/components/shell/sidebar-toggle";
import { SpineBand } from "@/components/shell/spine-band";
import { CommandPalette } from "@/components/shell/command-palette";
import { UserMenu } from "@/components/shell/user-menu";
import { getCurrentUser } from "@/lib/auth";
import { getSchool, getThreads } from "@/lib/data/school";
import { spineLine } from "@/lib/escola/lugar";

async function CurrentUserMenu() {
  const user = await getCurrentUser();
  return <UserMenu name={user.name} email={user.email} />;
}

/** As conversas recentes. No desktop aparecem só as que cabem; a lista inteira fica em /conversas. */
async function SidebarHistory() {
  const threads = await getThreads();
  return (
    <section aria-labelledby="conversas" className="flex flex-col lg:min-h-0 lg:flex-1 lg:rail:hidden">
      <h2 id="conversas" className="flex items-center justify-between px-3 text-sm font-semibold text-chalk">
        Conversas
        {threads.length > 0 ? (
          <Link href="/conversas" className="-my-1 py-1 text-sm font-medium text-chalk-2 hover:text-chalk">
            Ver todas
          </Link>
        ) : null}
      </h2>
      <div className="mt-1 lg:min-h-0 lg:flex-1 lg:overflow-hidden">
        {threads.length === 0 ? <p className="px-3 text-sm text-chalk-2">As suas perguntas ficam aqui.</p> : <ThreadLinks threads={threads} />}
      </div>
    </section>
  );
}

/** Conteúdo da barra lateral, usado no desktop e na gaveta do celular. */
function SidebarContent() {
  return (
    <>
      <Link
        href="/descubra"
        className="self-start px-2 text-chalk lg:rail:self-center lg:rail:px-0"
        aria-label="matricula.tech, ir para a Descubra"
      >
        <Brand className="lg:rail:[&>span]:hidden" />
      </Link>
      <Link
        href="/assistente"
        aria-label="Nova conversa"
        className="group relative flex h-10 items-center gap-2 rounded-control border border-board-line px-3 text-[15px] font-medium text-chalk hover:bg-board-2 lg:rail:size-10 lg:rail:justify-center lg:rail:px-0"
      >
        <PenLine aria-hidden className="size-[18px] shrink-0 text-giz" />
        <span className="lg:rail:hidden">Nova conversa</span>
        <RailTip>Nova conversa</RailTip>
      </Link>
      {/* usePathname só resolve na requisição: o esqueleto mostra a navegação sem item marcado. */}
      <Suspense fallback={<SidebarNavView pathname={null} />}>
        <SidebarNav />
      </Suspense>
      <Suspense fallback={<div className="lg:flex-1" />}>
        <SidebarHistory />
      </Suspense>
      <SidebarToggle />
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
    <div className="min-h-dvh lg:grid lg:grid-cols-[256px_minmax(0,1fr)] lg:rail:grid-cols-[64px_minmax(0,1fr)]">
      {/* O menu cabe na altura da tela: nada rola. Só em janela muito baixa a rolagem volta, para nenhum item ficar inalcançável.
          Recolhido, o conteúdo pode passar da borda: é por onde saem as dicas dos ícones. */}
      <aside
        id="menu-lateral"
        className="scroll-board sticky top-0 z-30 hidden h-dvh flex-col gap-4 overflow-hidden bg-board px-4 py-5 *:shrink-0 lg:flex lg:rail:items-center lg:rail:overflow-visible lg:rail:px-3 [@media(max-height:600px)]:overflow-y-auto"
      >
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
