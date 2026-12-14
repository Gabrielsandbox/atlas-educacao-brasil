import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { authClient, authEnabled, GROK_PROVIDERS, signIn } from "@/lib/auth/client";
import { Mark } from "@/components/site/site-header";

type LoginSearch = {
  modo: "entrar" | "criar";
  plano?: string;
  intervalo?: string;
};

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): LoginSearch => ({
    modo: search.modo === "criar" ? "criar" : "entrar",
    plano: typeof search.plano === "string" ? search.plano : undefined,
    intervalo: search.intervalo === "mensal" || search.intervalo === "anual" ? search.intervalo : undefined,
  }),
  component: LoginPage,
});

function LoginPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const criar = search.modo === "criar";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  function rememberPlan() {
    if (search.plano && search.intervalo) {
      sessionStorage.setItem(
        "atlas.plan",
        JSON.stringify({ planCode: search.plano, billingInterval: search.intervalo }),
      );
    }
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      if (criar) {
        const signed = await authClient.signUp.email({
          name: name.trim(),
          email: email.trim(),
          password,
          callbackURL: "/conta",
        });
        if (signed.error) throw new Error(signed.error.message ?? "Não foi possível criar a conta.");
      } else {
        const signed = await authClient.signIn.email({
          email: email.trim(),
          password,
          callbackURL: "/conta",
        });
        if (signed.error) throw new Error(signed.error.message ?? "E-mail ou senha não conferem.");
      }
      rememberPlan();
      await navigate({ to: "/conta" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível entrar.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="min-h-screen bg-bg md:grid md:grid-cols-2">
      <aside className="field-dots hidden flex-col justify-between border-r border-line p-10 md:flex">
        <Mark />
        <div>
          <h2 className="max-w-sm text-4xl font-semibold tracking-tight">Dado oficial, sem planilha solta.</h2>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
            A conta guarda o segmento da instituição. O atlas abre depois disso.
          </p>
        </div>
        <p className="font-mono text-xs text-faint">46,0 mi na básica · 10,6 mi no superior</p>
      </aside>
      <main className="flex min-h-screen flex-col">
        <div className="flex items-center justify-between px-4 py-4 md:justify-end">
          <Mark className="md:hidden" />
          <Link to="/" className="text-sm text-muted hover:text-fg">
            Início
          </Link>
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 pb-12">
          <h1 className="text-2xl font-semibold tracking-tight">
            {criar ? "Criar conta" : "Entrar no Atlas"}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {criar ? "A instituição vem no passo seguinte." : "Use o mesmo e-mail da conta."}
          </p>
          {authEnabled ? (
            <div className="mt-6 grid gap-2">
              {GROK_PROVIDERS.map((provider) => (
                <button
                  key={provider.providerId}
                  type="button"
                  className="min-h-11 rounded-md border border-line bg-surface text-sm"
                  onClick={() => {
                    rememberPlan();
                    void signIn(provider.providerId, { callbackURL: "/conta" }).catch((err: unknown) => {
                      setError(err instanceof Error ? err.message : "Não foi possível entrar.");
                    });
                  }}
                >
                  Continuar com {provider.label}
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-6 text-sm text-muted">O acesso está desligado.</p>
          )}
          <div className="my-5 flex items-center gap-3 text-xs text-faint">
            <span className="h-px flex-1 bg-line" />
            ou
            <span className="h-px flex-1 bg-line" />
          </div>
          <form className="space-y-3" onSubmit={(event) => void onSubmit(event)}>
            {criar ? <Field label="Nome" value={name} onChange={setName} autoComplete="name" /> : null}
            <Field label="E-mail" value={email} onChange={setEmail} type="email" autoComplete="email" />
            <Field
              label="Senha"
              value={password}
              onChange={setPassword}
              type="password"
              autoComplete={criar ? "new-password" : "current-password"}
            />
            {error ? <p className="text-sm text-negative">{error}</p> : null}
            <button
              type="submit"
              disabled={pending || password.length < 8 || !email.includes("@") || (criar && name.trim().length < 2)}
              className="min-h-11 w-full rounded-md bg-fg text-sm font-medium text-bg disabled:opacity-50"
            >
              {pending ? "Aguarde…" : criar ? "Criar conta" : "Entrar"}
            </button>
          </form>
          <p className="mt-6 text-sm text-muted">
            {criar ? "Já tem conta?" : "Ainda não tem conta?"}{" "}
            <Link
              to="/login"
              search={{ modo: criar ? "entrar" : "criar", plano: search.plano, intervalo: search.intervalo }}
              className="text-fg underline-offset-4 hover:underline"
            >
              {criar ? "Entrar" : "Criar conta"}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <label className="block text-sm">
      <span className="text-muted">{label}</span>
      <input
        required
        type={type}
        value={value}
        autoComplete={autoComplete}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 min-h-11 w-full rounded-md border border-line bg-surface px-3 text-fg outline-none focus:border-accent"
      />
    </label>
  );
}
