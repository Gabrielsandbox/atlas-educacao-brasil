"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth";
import { HOME_PATH, safeNextPath } from "@/lib/navigation";
import { createClient } from "@/lib/supabase/server";

export type FormState = {
  /** Erro geral do formulário. */
  error?: string;
  /** Erros por campo, na ordem do formulário. */
  fieldErrors?: Record<string, string>;
  /** Mensagem de sucesso quando a ação não redireciona. */
  message?: string;
  /** Valores devolvidos para o formulário não esvaziar depois de um erro. */
  values?: Record<string, string>;
};

const email = z.string().trim().toLowerCase().pipe(z.email("Digite um e-mail válido, como nome@empresa.com."));
const password = z.string().min(8, "Use pelo menos 8 caracteres.").max(72, "Use no máximo 72 caracteres.");
const name = z.string().trim().min(2, "Digite seu nome.").max(80, "Use no máximo 80 caracteres.");

function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    result[key] ??= issue.message;
  }
  return result;
}

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

async function siteOrigin(): Promise<string> {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const list = await headers();
  const host = list.get("x-forwarded-host") ?? list.get("host");
  const protocol = list.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  return `${protocol}://${host}`;
}

export async function signIn(_previous: FormState, form: FormData): Promise<FormState> {
  const values = { email: text(form, "email") };
  const parsed = z.object({ email, password: z.string().min(1, "Digite sua senha.") }).safeParse({
    email: values.email,
    password: text(form, "password"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.code === "email_not_confirmed") {
      return { error: "Confirme seu e-mail antes de entrar. O link está na mensagem que enviamos.", values };
    }
    if (error.code === "invalid_credentials") {
      return { error: "E-mail ou senha não conferem.", values };
    }
    return { error: "Não foi possível entrar agora. Tente de novo em instantes.", values };
  }

  revalidatePath("/", "layout");
  redirect(safeNextPath(text(form, "next")));
}

export async function signUp(_previous: FormState, form: FormData): Promise<FormState> {
  const values = { name: text(form, "name"), email: text(form, "email") };
  const parsed = z.object({ name, email, password }).safeParse({ ...values, password: text(form, "password") });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.name },
      emailRedirectTo: `${await siteOrigin()}/auth/callback`,
    },
  });
  if (error) {
    if (error.code === "weak_password") return { fieldErrors: { password: "Escolha uma senha mais forte." }, values };
    if (error.code === "over_email_send_rate_limit") {
      return { error: "Muitos cadastros em pouco tempo. Aguarde alguns minutos e tente de novo.", values };
    }
    return { error: "Não foi possível criar a conta agora. Tente de novo em instantes.", values };
  }

  // Com confirmação de e-mail ligada não há sessão ainda. A resposta é a mesma
  // para e-mail novo e já cadastrado, para não revelar quem tem conta.
  if (!data.session) {
    return { message: `Enviamos um link de confirmação para ${parsed.data.email}. Abra-o para entrar.` };
  }
  revalidatePath("/", "layout");
  redirect(HOME_PATH);
}

export async function requestPasswordReset(_previous: FormState, form: FormData): Promise<FormState> {
  const values = { email: text(form, "email") };
  const parsed = z.object({ email }).safeParse(values);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${await siteOrigin()}/auth/callback?next=/redefinir-senha`,
  });
  if (error?.code === "over_email_send_rate_limit") {
    return { error: "Muitos pedidos em pouco tempo. Aguarde alguns minutos e tente de novo.", values };
  }
  // Mesma resposta exista a conta ou não.
  return { message: `Se ${parsed.data.email} tiver conta, o link para criar uma nova senha chega em instantes.` };
}

export async function updatePassword(_previous: FormState, form: FormData): Promise<FormState> {
  await getCurrentUser();
  const parsed = z.object({ password }).safeParse({ password: text(form, "password") });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password") return { fieldErrors: { password: "Escolha uma senha diferente da atual." } };
    if (error.code === "weak_password") return { fieldErrors: { password: "Escolha uma senha mais forte." } };
    return { error: "Não foi possível salvar a senha. Tente de novo em instantes." };
  }
  return { message: "Senha salva." };
}

export async function updateProfile(_previous: FormState, form: FormData): Promise<FormState> {
  await getCurrentUser();
  const values = { name: text(form, "name") };
  const parsed = z.object({ name }).safeParse(values);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ data: { full_name: parsed.data.name } });
  if (error) return { error: "Não foi possível salvar o nome. Tente de novo em instantes.", values };

  revalidatePath("/", "layout");
  return { message: "Nome salvo.", values: { name: parsed.data.name } };
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/entrar");
}
