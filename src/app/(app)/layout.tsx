import Link from "next/link";
import { Suspense, useId } from "react";

import { Ask } from "@/components/escola/ask";
import { Wordmark } from "@/components/shell/brand";
import { CommandPalette, PaletteTrigger } from "@/components/shell/command-palette";
import { MobileDrawer, MobileDrawerFallback } from "@/components/shell/mobile-drawer";
import { SidebarNav, SidebarNavView, ThreadLinks } from "@/components/shell/nav";
import { SidebarToggle } from "@/components/shell/sidebar-toggle";
import { SpineBand } from "@/components/shell/spine-band";
import { TopActions } from "@/components/shell/top-actions";
import { Avatar, UserMenu } from "@/components/shell/user-menu";
import { getCurrentUser } from "@/lib/auth";
import { getStories } from "@/lib/data/feed";
import { getSchool, getThreads } from "@/lib/data/school";
import { spineLine } from "@/lib/escola/lugar";
import { HOME_PATH } from "@/lib/navigation";

/** Título de seção do menu lateral. Quando é link, leva à lista inteira. */
const SECTION_LABEL = "block px-5 text-[13px] leading-[18px] text-chalk-2";
/** Linha de "nada por aqui" de uma seção do menu. */
const SECTION_EMPTY = "mt-3 px-5 text-sm leading-5 text-ink-4";

/** Três formas soltas, só enfeite: marcam o cartão da instituição no menu. */
function Shapes({ className }: { className?: string }) {
  // O menu é montado duas vezes (desktop e gaveta do celular): cada cópia tem os seus degradês.
  const id = useId();
  return (
    <svg viewBox="0 0 46 58" aria-hidden className={className} width="46" height="58" fill="none">
      <defs>
        <radialGradient id={`${id}-a`} cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor="#7fd0f5" />
          <stop offset="1" stopColor="#2f7fd6" />
        </radialGradient>
        <radialGradient id={`${id}-b`} cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor="#f6cf7a" />
          <stop offset="1" stopColor="#d88a2a" />
        </radialGradient>
        <radialGradient id={`${id}-c`} cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor="#f3a3dc" />
          <stop offset="1" stopColor="#c05ab4" />
        </radialGradient>
      </defs>
      <rect x="26" y="1" width="15" height="15" rx="4.5" transform="rotate(18 33.5 8.5)" fill={`url(#${id}-a)`} />
      <circle cx="9.5" cy="27" r="8.5" fill={`url(#${id}-b)`} />
      <path d="M28 40.5a6 6 0 0 1 12 0v9a6 6 0 0 1-12 0z" transform="rotate(-14 34 45)" fill={`url(#${id}-c)`} />
    </svg>
  );
}

/** Seção do menu lateral: o título aparece de imediato, o conteúdo chega quando o dado chega. */
function SidebarSection({ id, title, href, className, children }: { id: string; title: string; href?: string; className?: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className={className}>
      <h2 id={id}>
        {href ? (
          <Link href={href} className={`${SECTION_LABEL} transition-colors hover:text-chalk`}>
            {title}
          </Link>
        ) : (
          <span className={SECTION_LABEL}>{title}</span>
        )}
      </h2>
      {children}
    </section>
  );
}

/** Linhas de espera de uma lista do menu, do tamanho das linhas que vão chegar. */
function ListSkeleton({ rows }: { rows: number }) {
  return (
    <div aria-hidden className="mt-3 flex flex-col gap-3 px-5">
      {Array.from({ length: rows }, (_, row) => (
        <span key={row} className="skeleton h-5" style={{ width: `${88 - row * 14}%` }} />
      ))}
    </div>
  );
}

/**
 * A instituição e a frase com a leitura do lugar. Fica no menu em todas as
 * telas: é o fio que liga as funções.
 */
async function SchoolCard() {
  const school = await getSchool();
  if (!school) return null;
  const line = spineLine(school.place);
  return (
    <div className="relative mx-3 mt-4 rounded-[10px] border border-line-strong p-2.5">
      <div className="min-h-12 pr-14">
        <Link href="/instituicao" className="block truncate text-xs leading-4 font-medium text-chalk underline-offset-2 hover:underline">
          {school.profile.institutionName}
        </Link>
        <p className="line-clamp-3 text-xs leading-4 text-chalk-2">{line}</p>
      </div>
      <Shapes className="pointer-events-none absolute top-2.5 right-3" />
      <Link
        href={`/assistente?q=${encodeURIComponent(`Na minha escola, ${line} O que eu faço com isso?`.slice(0, 500))}`}
        className="mt-5 flex h-8 items-center justify-center rounded-md bg-board-2 text-sm font-medium text-chalk transition-colors hover:bg-sunken pointer-coarse:h-11"
      >
        Perguntar ao analista
      </Link>
    </div>
  );
}

/** As últimas notícias guardadas. A lista inteira fica em /salvos. */
async function SavedLinks() {
  const stories = await getStories({ savedOnly: true, limit: 3 });
  if (stories.length === 0) return <p className={SECTION_EMPTY}>Nenhuma notícia salva</p>;
  return (
    <ul className="mt-1.5 px-2">
      {stories.map((story) => (
        <li key={story.id}>
          <a
            href={story.sources[0]?.url ?? "/salvos"}
            target="_blank"
            rel="noopener noreferrer"
            title={story.title}
            className="block truncate rounded-md px-3 py-1.5 text-sm text-chalk-2 transition-colors hover:bg-board-2 hover:text-chalk pointer-coarse:py-3"
          >
            {story.title}
            <span className="sr-only"> (abre em outra aba)</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** As conversas recentes. No desktop aparecem só as que cabem; a lista inteira fica em /conversas. */
async function HistoryLinks() {
  const threads = await getThreads();
  if (threads.length === 0) return <p className={SECTION_EMPTY}>Nenhuma conversa recente</p>;
  return (
    <div className="mt-1.5 px-2 lg:min-h-0 lg:flex-1 lg:overflow-hidden">
      <ThreadLinks threads={threads} />
    </div>
  );
}

async function CurrentUserMenu() {
  const user = await getCurrentUser();
  return <UserMenu name={user.name} email={user.email} />;
}

/** Conteúdo da barra lateral, usado no desktop e na gaveta do celular. */
function SidebarContent() {
  return (
    <>
      <div className="flex h-14 shrink-0 items-center justify-between pr-3.5 pl-5 lg:rail:h-auto lg:rail:flex-col lg:rail:px-0 lg:rail:pt-2.5">
        <Link href={HOME_PATH} aria-label="matricula.tech, ir para o início" className="text-chalk lg:rail:hidden">
          <Wordmark />
        </Link>
        <div className="flex items-center lg:rail:flex-col-reverse lg:rail:gap-1">
          <PaletteTrigger />
          <SidebarToggle />
        </div>
      </div>

      {/* usePathname só resolve na requisição: o esqueleto mostra a navegação sem item marcado. */}
      <Suspense fallback={<SidebarNavView pathname={null} />}>
        <SidebarNav />
      </Suspense>

      {/* As seções ocupam o que sobra da altura e não rolam: a lista de conversas mostra só o que cabe. */}
      <div className="flex flex-col pb-3 lg:min-h-0 lg:flex-1 lg:overflow-hidden lg:rail:hidden">
        <SidebarSection id="menu-instituicao" title="Instituição" className="mt-6 shrink-0">
          <Suspense fallback={<div aria-hidden className="skeleton mx-3 mt-4 h-[120px] rounded-[10px]" />}>
            <SchoolCard />
          </Suspense>
        </SidebarSection>
        <SidebarSection id="menu-salvos" title="Salvos" href="/salvos" className="mt-7 shrink-0">
          <Suspense fallback={<ListSkeleton rows={1} />}>
            <SavedLinks />
          </Suspense>
        </SidebarSection>
        <SidebarSection id="menu-conversas" title="Conversas" href="/conversas" className="mt-7 flex flex-col lg:min-h-0 lg:flex-1">
          <Suspense fallback={<ListSkeleton rows={3} />}>
            <HistoryLinks />
          </Suspense>
        </SidebarSection>
      </div>

      <div className="mt-auto flex h-13 w-full shrink-0 items-center justify-between gap-3 border-t border-line px-5 pointer-coarse:h-16 lg:rail:justify-center lg:rail:px-0">
        <Suspense
          fallback={
            <span className="flex items-center gap-2.5">
              <Avatar />
              <span className="skeleton h-4 w-20 lg:rail:hidden" />
            </span>
          }
        >
          <CurrentUserMenu />
        </Suspense>
        <Link
          href="/planos"
          className="flex h-6 shrink-0 items-center rounded-full border border-line px-2.5 text-xs font-medium text-chalk transition-colors hover:bg-board-2 pointer-coarse:h-11 pointer-coarse:px-4 lg:rail:hidden"
        >
          Ver planos
        </Link>
      </div>
    </>
  );
}

/**
 * A leitura do lugar em uma faixa, para quando o cartão do menu não está à
 * vista: no celular e com o menu recolhido.
 */
async function SchoolSpine() {
  const school = await getSchool();
  if (!school) return null;
  const line = spineLine(school.place);
  return (
    <SpineBand>
      <div className="border-b border-line px-5 py-2.5 lg:hidden lg:px-10 lg:rail:block">
        <p className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-2">
          <span>
            <span className="font-medium text-ink">{school.profile.institutionName}.</span> {line}
          </span>
          <Ask q={`Na minha escola, ${line} O que eu faço com isso?`}>Perguntar</Ask>
        </p>
      </div>
    </SpineBand>
  );
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:rail:grid-cols-[56px_minmax(0,1fr)]">
      {/* Primeiro item do Tab: quem navega pelo teclado pula o menu e vai direto ao conteúdo. */}
      <a
        href="#conteudo"
        className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:top-3 focus-visible:left-3 focus-visible:z-50 focus-visible:rounded-md focus-visible:bg-ink focus-visible:px-3 focus-visible:py-2 focus-visible:text-sm focus-visible:font-medium focus-visible:text-paper"
      >
        Pular para o conteúdo
      </a>
      {/* O menu cabe na altura da tela: nada rola. Só em janela muito baixa a rolagem volta, para nenhum item ficar inalcançável.
          Os menus suspensos e as dicas dos ícones saem pela borda, por isso o menu em si não corta o que passa dele. */}
      <aside
        id="menu-lateral"
        className="scroll-board sticky top-0 z-30 hidden h-dvh flex-col border-r border-line bg-board lg:flex lg:rail:items-center [@media(max-height:560px)]:overflow-y-auto"
      >
        <SidebarContent />
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 bg-paper pr-3.5 pl-5 lg:pl-10">
          <Link href={HOME_PATH} aria-label="matricula.tech, ir para o início" className="text-ink lg:hidden">
            <Wordmark className="text-[1.15rem]" />
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <TopActions />
            <Suspense fallback={<MobileDrawerFallback />}>
              <MobileDrawer>
                <SidebarContent />
              </MobileDrawer>
            </Suspense>
          </div>
        </header>

        <Suspense fallback={null}>
          <SchoolSpine />
        </Suspense>

        <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-[1240px] flex-1 px-5 pt-4 pb-16 outline-none lg:px-10">
          {children}
        </main>
      </div>

      <CommandPalette />
    </div>
  );
}
