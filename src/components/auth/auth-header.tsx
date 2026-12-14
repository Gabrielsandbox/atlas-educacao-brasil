export function AuthHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <header className="mb-8">
      <h1 className="font-serif text-3xl leading-tight font-medium text-ink">{title}</h1>
      {children ? <p className="mt-2 text-ink-2">{children}</p> : null}
    </header>
  );
}

export function AuthFooter({ children }: { children: React.ReactNode }) {
  return <p className="mt-8 border-t border-line pt-6 text-sm text-ink-2">{children}</p>;
}

export const authLinkClass = "font-medium text-brand-strong underline-offset-4 hover:underline";
