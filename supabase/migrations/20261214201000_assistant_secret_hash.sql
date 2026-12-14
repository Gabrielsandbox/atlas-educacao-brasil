-- O segredo do servidor passa a ser conferido pelo hash, como as chaves das
-- integrações. O valor fica só nas variáveis de ambiente do app
-- (AI_USAGE_SECRET); o banco guarda o SHA-256 na linha de limites, que nenhum
-- papel da API consegue ler.

alter table public.ai_limits add column server_secret_hash text;

comment on column public.ai_limits.server_secret_hash is 'SHA-256 em hexadecimal do AI_USAGE_SECRET do servidor. Sem ele o assistente não abre nenhuma pergunta.';

create or replace function public.verify_ai_secret(candidate text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.ai_limits
    where server_secret_hash is not null
      and server_secret_hash = encode(sha256(convert_to(coalesce(candidate, ''), 'UTF8')), 'hex')
  );
$$;

revoke execute on function public.verify_ai_secret(text) from public, anon, authenticated;
