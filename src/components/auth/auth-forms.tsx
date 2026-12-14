"use client";

import Link from "next/link";
import { useActionState } from "react";

import { Field } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";
import {
  requestPasswordReset,
  signIn,
  signUp,
  updatePassword,
  type FormState,
} from "@/lib/actions/auth";

const EMPTY: FormState = {};

const linkClass = "font-medium text-brand-strong underline-offset-4 hover:underline";

export function SignInForm({ next, linkError }: { next?: string; linkError?: boolean }) {
  const [state, action] = useActionState(signIn, EMPTY);
  const error = state.error ?? (linkError ? "O link expirou ou já foi usado. Entre com sua senha ou peça um novo link." : undefined);

  return (
    <form action={action} noValidate className="flex flex-col gap-5">
      {error ? <Notice tone="error">{error}</Notice> : null}
      <input type="hidden" name="next" value={next ?? ""} />
      <Field
        label="E-mail"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
        required
      />
      <div className="flex flex-col gap-1.5">
        <Field
          label="Senha"
          name="password"
          type="password"
          autoComplete="current-password"
          error={state.fieldErrors?.password}
          required
        />
        <Link href="/recuperar-senha" className={`self-start text-sm ${linkClass}`}>
          Esqueci minha senha
        </Link>
      </div>
      <SubmitButton className="h-11 w-full">Entrar</SubmitButton>
    </form>
  );
}

export function SignUpForm() {
  const [state, action] = useActionState(signUp, EMPTY);
  if (state.message) return <Notice tone="success">{state.message}</Notice>;

  return (
    <form action={action} noValidate className="flex flex-col gap-5">
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      <Field
        label="Nome"
        name="name"
        autoComplete="name"
        defaultValue={state.values?.name}
        error={state.fieldErrors?.name}
        required
      />
      <Field
        label="E-mail"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
        required
      />
      <Field
        label="Senha"
        name="password"
        type="password"
        autoComplete="new-password"
        hint="Pelo menos 8 caracteres."
        error={state.fieldErrors?.password}
        required
      />
      <SubmitButton className="h-11 w-full">Criar conta</SubmitButton>
    </form>
  );
}

export function ResetRequestForm() {
  const [state, action] = useActionState(requestPasswordReset, EMPTY);
  if (state.message) return <Notice tone="success">{state.message}</Notice>;

  return (
    <form action={action} noValidate className="flex flex-col gap-5">
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      <Field
        label="E-mail"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
        required
      />
      <SubmitButton className="h-11 w-full">Enviar link</SubmitButton>
    </form>
  );
}

export function NewPasswordForm({ doneHref }: { doneHref?: string }) {
  const [state, action] = useActionState(updatePassword, EMPTY);

  return (
    <form action={action} noValidate className="flex flex-col gap-5">
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      {state.message ? (
        <Notice tone="success">
          {state.message}{" "}
          {doneHref ? (
            <Link href={doneHref} className={linkClass}>
              Ir para o início
            </Link>
          ) : null}
        </Notice>
      ) : null}
      <Field
        key={state.message ? "saved" : "editing"}
        label="Nova senha"
        name="password"
        type="password"
        autoComplete="new-password"
        hint="Pelo menos 8 caracteres."
        error={state.fieldErrors?.password}
        required
      />
      <SubmitButton className={doneHref ? "h-11 w-full" : "self-start"}>Salvar senha</SubmitButton>
    </form>
  );
}
