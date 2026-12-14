-- Leitura da escola: ficha da instituição, intenção de plano, memória do
-- assistente e conversas. Tudo por usuário: cada um lê e altera só o que é seu.

create table public.institution_profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  segment text not null check (segment in ('escola', 'rede', 'faculdade', 'profissional', 'gestao', 'pesquisa')),
  institution_name text not null check (char_length(institution_name) between 2 and 160),
  teaching_level text not null default '',
  role_title text not null check (char_length(role_title) between 2 and 40),
  city text not null default '',
  state text not null default '' check (char_length(state) <= 2),
  address text not null default '',
  neighborhood text not null default '',
  courses text not null default '',
  hours text not null default '',
  shifts text not null default '',
  dependence text not null default '' check (dependence in ('', 'privada', 'publica', 'filantropica')),
  -- Texto, como na ficha: a pessoa escreve "420", "R$ 980", "78%".
  enrollment text not null default '',
  tuition text not null default '',
  occupancy text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.institution_profiles is 'Ficha da instituição de cada usuário. É o caso concreto da leitura da escola.';

create table public.plan_intents (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  plan_code text not null check (plan_code in ('observatorio', 'instituicao', 'rede')),
  billing_interval text not null check (billing_interval in ('mensal', 'anual')),
  -- Ainda não há provedor de pagamento: a escolha fica registrada à espera dele.
  status text not null default 'aguardando_provedor',
  updated_at timestamptz not null default now()
);
comment on table public.plan_intents is 'Plano que o usuário escolheu, à espera de um provedor de pagamento.';

create table public.agent_memory (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  facts jsonb not null default '[]'::jsonb,
  priorities jsonb not null default '[]'::jsonb,
  open_questions jsonb not null default '[]'::jsonb,
  turns integer not null default 0 check (turns >= 0),
  updated_at timestamptz not null default now()
);
comment on table public.agent_memory is 'Dossiê que o assistente monta a partir do que o usuário conta sobre a própria escola.';

create table public.chat_threads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  -- [{ role, content, sources, follow }], na ordem da conversa.
  messages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index chat_threads_user_updated_idx on public.chat_threads (user_id, updated_at desc);
comment on table public.chat_threads is 'Conversas com o assistente, uma linha por conversa.';

alter table public.institution_profiles enable row level security;
alter table public.plan_intents enable row level security;
alter table public.agent_memory enable row level security;
alter table public.chat_threads enable row level security;

revoke all on
  public.institution_profiles, public.plan_intents, public.agent_memory, public.chat_threads
from anon, authenticated;

grant select, insert, update on
  public.institution_profiles, public.plan_intents, public.agent_memory
to authenticated;
grant select, insert, update, delete on public.chat_threads to authenticated;

create policy "Usuário lê a própria ficha"
  on public.institution_profiles for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Usuário cria a própria ficha"
  on public.institution_profiles for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Usuário altera a própria ficha"
  on public.institution_profiles for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Usuário lê a própria intenção de plano"
  on public.plan_intents for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Usuário registra a própria intenção de plano"
  on public.plan_intents for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Usuário altera a própria intenção de plano"
  on public.plan_intents for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Usuário lê a própria memória"
  on public.agent_memory for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Usuário cria a própria memória"
  on public.agent_memory for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Usuário altera a própria memória"
  on public.agent_memory for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Usuário lê as próprias conversas"
  on public.chat_threads for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Usuário cria as próprias conversas"
  on public.chat_threads for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Usuário altera as próprias conversas"
  on public.chat_threads for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Usuário apaga as próprias conversas"
  on public.chat_threads for delete to authenticated
  using ((select auth.uid()) = user_id);
