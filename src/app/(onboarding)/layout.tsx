import { Brand } from "@/components/shell/brand";

/** Tela da ficha: painel da marca à esquerda, formulário rolável à direita. */
export default function OnboardingLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-dvh lg:grid lg:h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:overflow-hidden">
      <aside className="hidden flex-col justify-between bg-board p-12 text-chalk lg:flex">
        <Brand />
        <div>
          <p className="max-w-md font-serif text-[2rem] leading-[1.15] font-medium">A ficha deixa o assistente no seu caso.</p>
          <p className="mt-4 max-w-md text-chalk-2">
            Segmento e papel são o mínimo. Endereço, cursos, horário e matrícula são opcionais. Com eles, a resposta deixa de ser a do Brasil e passa a ser a da sua escola.
          </p>
        </div>
        <p className="text-sm text-chalk-2">O que você informa aqui só aparece para a sua conta.</p>
      </aside>
      <main className="bg-surface px-6 py-10 lg:h-dvh lg:overflow-y-auto lg:px-16 lg:py-14">
        <div className="mx-auto w-full max-w-md">
          <Brand className="mb-10 text-ink lg:hidden [&>svg]:text-brand" />
          {children}
        </div>
      </main>
    </div>
  );
}
