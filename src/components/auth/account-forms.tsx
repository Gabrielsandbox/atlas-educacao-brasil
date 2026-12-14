"use client";

import { LogOut } from "lucide-react";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { SubmitButton } from "@/components/ui/submit-button";
import { signOut, updateProfile, type FormState } from "@/lib/actions/auth";

const EMPTY: FormState = {};

export function ProfileForm({ name, email }: { name: string; email: string }) {
  const [state, action] = useActionState(updateProfile, EMPTY);
  return (
    <form action={action} noValidate className="flex max-w-md flex-col gap-5">
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      {state.message ? <Notice tone="success">{state.message}</Notice> : null}
      <Field label="Nome" name="name" autoComplete="name" defaultValue={state.values?.name ?? name} error={state.fieldErrors?.name} required />
      <Field label="E-mail" name="email" type="email" value={email} readOnly hint="O e-mail identifica sua conta e não pode ser alterado aqui." className="bg-paper text-ink-2" />
      <SubmitButton className="self-start">Salvar nome</SubmitButton>
    </form>
  );
}

export function SignOutButton() {
  return (
    <form action={signOut}>
      <Button type="submit" variant="secondary">
        <LogOut aria-hidden className="size-4" />
        Sair
      </Button>
    </form>
  );
}
