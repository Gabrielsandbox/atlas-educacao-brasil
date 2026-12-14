-- Atlas Educação: schema inicial.
--
-- Três grupos de tabelas:
--   1. Referência de mercado (data_sources, territories, indicators, observations):
--      escrita só pelo pipeline Python, leitura por qualquer usuário autenticado.
--   2. Feed (feed_sources, stories, articles, feed_runs): escrita só pela Edge
--      Function ingest-feed (service_role), leitura por qualquer usuário autenticado.
--   3. Dados do usuário (saved_stories): cada usuário enxerga e altera só o que é seu.
--
-- Nada é legível pelo papel anon: o app exige login.

-- ---------------------------------------------------------------------------
-- 1. Referência de mercado
-- ---------------------------------------------------------------------------

create table public.data_sources (
  id bigint generated always as identity primary key,
  slug text not null unique,
  name text not null,
  publisher text not null,
  segment text not null,
  kind text not null,
  url text,
  coverage text,
  format text,
  update_frequency text,
  notes text
);
comment on table public.data_sources is 'Catálogo das fontes de dados que alimentam os indicadores.';

create table public.territories (
  code text primary key,
  name text not null,
  kind text not null check (kind in ('pais', 'uf')),
  region text
);
comment on table public.territories is 'Recortes territoriais: BR e as unidades da federação.';

create table public.indicators (
  id bigint generated always as identity primary key,
  slug text not null unique,
  name text not null,
  segment text not null check (segment in ('basica', 'superior', 'profissional', 'qualidade', 'financiamento')),
  unit text not null check (unit in ('count', 'percent', 'index', 'brl')),
  description text,
  source_id bigint references public.data_sources (id)
);
create index indicators_source_id_idx on public.indicators (source_id);
comment on table public.indicators is 'Definição de cada indicador. Os valores ficam em observations.';

create table public.observations (
  indicator_id bigint not null references public.indicators (id) on delete cascade,
  territory_code text not null references public.territories (code),
  year smallint not null check (year between 1990 and 2100),
  -- Corte dentro do indicador: total, publica, privada, ead, presencial, anos_iniciais...
  dimension text not null default 'total',
  value numeric not null,
  -- oficial: publicado pela fonte. aproximado: arredondado ou ordem de grandeza.
  -- estimativa: projeção da própria fonte. reconstrucao: série remontada de notas antigas.
  status text not null default 'oficial' check (status in ('oficial', 'aproximado', 'estimativa', 'reconstrucao')),
  note text,
  updated_at timestamptz not null default now(),
  primary key (indicator_id, territory_code, year, dimension)
);
create index observations_territory_code_idx on public.observations (territory_code);
comment on table public.observations is 'Um valor por indicador, território, ano e dimensão.';

-- ---------------------------------------------------------------------------
-- 2. Feed
-- ---------------------------------------------------------------------------

create table public.feed_sources (
  id bigint generated always as identity primary key,
  slug text not null unique,
  name text not null,
  feed_url text not null,
  site_url text,
  active boolean not null default true
);
comment on table public.feed_sources is 'Feeds RSS lidos pela ingestão.';

create table public.stories (
  id bigint generated always as identity primary key,
  title text not null,
  summary text not null default '',
  image_url text,
  published_at timestamptz not null,
  topics text[] not null default '{}',
  -- Palavras do título usadas para agrupar matérias de fontes diferentes.
  tokens text[] not null default '{}',
  search tsvector generated always as (
    to_tsvector('portuguese'::regconfig, title || ' ' || summary)
  ) stored,
  created_at timestamptz not null default now()
);
create index stories_published_at_idx on public.stories (published_at desc);
create index stories_topics_idx on public.stories using gin (topics);
create index stories_search_idx on public.stories using gin (search);
comment on table public.stories is 'Um assunto do dia. Agrupa as matérias de fontes diferentes sobre o mesmo fato.';

create table public.articles (
  id bigint generated always as identity primary key,
  story_id bigint not null references public.stories (id) on delete cascade,
  source_id bigint not null references public.feed_sources (id),
  url text not null unique,
  title text not null,
  summary text not null default '',
  image_url text,
  published_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index articles_story_id_idx on public.articles (story_id);
create index articles_source_id_idx on public.articles (source_id);
comment on table public.articles is 'Uma matéria de uma fonte, ligada ao assunto (story) a que pertence.';

create table public.feed_runs (
  id bigint generated always as identity primary key,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  fetched integer not null default 0,
  inserted integer not null default 0,
  failed_sources text[] not null default '{}'
);
create index feed_runs_finished_at_idx on public.feed_runs (finished_at desc);
comment on table public.feed_runs is 'Registro de cada execução da ingestão do feed.';

-- ---------------------------------------------------------------------------
-- 3. Dados do usuário
-- ---------------------------------------------------------------------------

create table public.saved_stories (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  story_id bigint not null references public.stories (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, story_id)
);
create index saved_stories_story_id_idx on public.saved_stories (story_id);
comment on table public.saved_stories is 'Assuntos que o usuário guardou para ler depois.';

-- ---------------------------------------------------------------------------
-- Privilégios e RLS
-- ---------------------------------------------------------------------------

alter table public.data_sources enable row level security;
alter table public.territories enable row level security;
alter table public.indicators enable row level security;
alter table public.observations enable row level security;
alter table public.feed_sources enable row level security;
alter table public.stories enable row level security;
alter table public.articles enable row level security;
alter table public.feed_runs enable row level security;
alter table public.saved_stories enable row level security;

revoke all on
  public.data_sources, public.territories, public.indicators, public.observations,
  public.feed_sources, public.stories, public.articles, public.feed_runs,
  public.saved_stories
from anon, authenticated;

grant select on
  public.data_sources, public.territories, public.indicators, public.observations,
  public.feed_sources, public.stories, public.articles, public.feed_runs
to authenticated;

grant select, insert, delete on public.saved_stories to authenticated;

-- A ingestão roda como service_role, que ignora RLS mas precisa dos privilégios.
grant select, insert, update, delete on
  public.feed_sources, public.stories, public.articles, public.feed_runs
to service_role;

-- Dados de referência e feed são iguais para todos: basta estar autenticado.
create policy "Usuários autenticados leem as fontes de dados"
  on public.data_sources for select to authenticated using (true);
create policy "Usuários autenticados leem os territórios"
  on public.territories for select to authenticated using (true);
create policy "Usuários autenticados leem os indicadores"
  on public.indicators for select to authenticated using (true);
create policy "Usuários autenticados leem as observações"
  on public.observations for select to authenticated using (true);
create policy "Usuários autenticados leem as fontes do feed"
  on public.feed_sources for select to authenticated using (true);
create policy "Usuários autenticados leem os assuntos"
  on public.stories for select to authenticated using (true);
create policy "Usuários autenticados leem as matérias"
  on public.articles for select to authenticated using (true);
create policy "Usuários autenticados leem o registro da ingestão"
  on public.feed_runs for select to authenticated using (true);

-- Salvos: só o dono.
create policy "Usuário lê os próprios salvos"
  on public.saved_stories for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Usuário salva em seu próprio nome"
  on public.saved_stories for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Usuário remove os próprios salvos"
  on public.saved_stories for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Autenticação da chamada agendada à Edge Function
-- ---------------------------------------------------------------------------

-- A Edge Function ingest-feed recebe um segredo no cabeçalho x-ingest-secret e
-- confere aqui. O segredo fica no Vault (nome: ingest_feed_secret) e o schema
-- vault não é exposto pela Data API, por isso a função precisa ser SECURITY
-- DEFINER. Só o service_role pode executá-la.
create function public.verify_ingest_secret(candidate text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from vault.decrypted_secrets
    where name = 'ingest_feed_secret'
      and decrypted_secret = candidate
  );
$$;

revoke execute on function public.verify_ingest_secret(text) from public, anon, authenticated;
grant execute on function public.verify_ingest_secret(text) to service_role;
