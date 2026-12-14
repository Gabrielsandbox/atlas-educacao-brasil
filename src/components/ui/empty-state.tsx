/** Tela ou bloco sem conteúdo: diz o que falta e o que fazer. */
export function EmptyState({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="rounded-card border border-dashed border-line-strong bg-surface px-6 py-12 text-center">
      <h2 className="font-serif text-xl font-medium text-ink">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-ink-2">{children}</p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}
