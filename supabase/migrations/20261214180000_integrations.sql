-- Integrações: os sistemas da instituição como fonte de dados.
--
-- Os dados chegam pela API de ingestão (chave por integração) e ficam em quatro
-- tabelas canônicas. Nenhuma delas tem coluna de nome, documento ou contato:
-- o que identifica uma pessoa é só o id opaco do sistema de origem.

create table public.integrations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  -- api: o sistema envia os dados. oauth: a matricula.tech busca no sistema (ainda sem conectores).
  kind text not null default 'api' check (kind in ('api', 'oauth')),
  provider text not null default 'api',
  status text not null default 'ativa' check (status in ('ativa', 'pausada')),
  records_received bigint not null default 0,
  last_received_at timestamptz,
  created_at timestamptz not null default now()
);
create index integrations_user_id_idx on public.integrations (user_id);
comment on table public.integrations is 'Cada sistema da instituição ligado à conta.';

create table public.integration_keys (
  id uuid primary key default gen_random_uuid(),
  integration_id uuid not null references public.integrations (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Só o começo da chave fica legível, para a pessoa reconhecê-la. O resto é hash.
  key_prefix text not null,
  key_hash text not null unique,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);
create index integration_keys_integration_id_idx on public.integration_keys (integration_id);
create index integration_keys_user_id_idx on public.integration_keys (user_id);
comment on table public.integration_keys is 'Chaves da API de ingestão. A chave em si nunca é gravada, só o hash SHA-256.';

create table public.school_classes (
  user_id uuid not null references auth.users (id) on delete cascade,
  integration_id uuid not null references public.integrations (id) on delete cascade,
  external_id text not null,
  school_year smallint not null,
  stage text not null,
  grade text not null default '',
  name text not null default '',
  shift text not null default '',
  capacity integer check (capacity >= 0),
  updated_at timestamptz not null default now(),
  primary key (integration_id, external_id)
);
create index school_classes_user_id_idx on public.school_classes (user_id, school_year);
comment on table public.school_classes is 'Turmas do sistema da instituição, com as vagas.';

create table public.school_enrollments (
  user_id uuid not null references auth.users (id) on delete cascade,
  integration_id uuid not null references public.integrations (id) on delete cascade,
  external_id text not null,
  class_external_id text,
  school_year smallint not null,
  stage text not null,
  grade text not null default '',
  shift text not null default '',
  status text not null check (status in ('ativa', 'cancelada', 'transferida', 'concluida', 'trancada')),
  enrolled_at date,
  left_at date,
  updated_at timestamptz not null default now(),
  primary key (integration_id, external_id)
);
create index school_enrollments_user_id_idx on public.school_enrollments (user_id, school_year);
comment on table public.school_enrollments is 'Matrículas do sistema da instituição, sem dado que identifique o aluno.';

create table public.school_leads (
  user_id uuid not null references auth.users (id) on delete cascade,
  integration_id uuid not null references public.integrations (id) on delete cascade,
  external_id text not null,
  stage text not null default '',
  grade text not null default '',
  source text not null default '',
  status text not null check (status in ('novo', 'visita_agendada', 'visitou', 'matriculado', 'perdido')),
  created_on date not null,
  visited_on date,
  enrolled_on date,
  lost_reason text not null default '',
  updated_at timestamptz not null default now(),
  primary key (integration_id, external_id)
);
create index school_leads_user_id_idx on public.school_leads (user_id, created_on);
comment on table public.school_leads is 'Interessados do funil de captação, sem dado que identifique a família.';

create table public.school_invoices (
  user_id uuid not null references auth.users (id) on delete cascade,
  integration_id uuid not null references public.integrations (id) on delete cascade,
  external_id text not null,
  enrollment_external_id text,
  reference_month date not null,
  amount numeric(12, 2) not null check (amount >= 0),
  discount numeric(12, 2) not null default 0 check (discount >= 0),
  status text not null check (status in ('paga', 'aberta', 'atrasada', 'cancelada')),
  due_date date,
  paid_at date,
  updated_at timestamptz not null default now(),
  primary key (integration_id, external_id)
);
create index school_invoices_user_id_idx on public.school_invoices (user_id, reference_month);
comment on table public.school_invoices is 'Cobranças de mensalidade do sistema da instituição.';

alter table public.integrations enable row level security;
alter table public.integration_keys enable row level security;
alter table public.school_classes enable row level security;
alter table public.school_enrollments enable row level security;
alter table public.school_leads enable row level security;
alter table public.school_invoices enable row level security;

revoke all on
  public.integrations, public.integration_keys, public.school_classes,
  public.school_enrollments, public.school_leads, public.school_invoices
from anon, authenticated;

-- O usuário cria, lê, pausa e apaga as próprias integrações e chaves.
grant select, insert, update, delete on public.integrations to authenticated;
grant select, insert, update on public.integration_keys to authenticated;
-- Os dados só entram pela API de ingestão. O usuário lê e pode apagar os dele.
grant select, delete on
  public.school_classes, public.school_enrollments, public.school_leads, public.school_invoices
to authenticated;

create policy "Usuário lê as próprias integrações" on public.integrations
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Usuário cria as próprias integrações" on public.integrations
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Usuário altera as próprias integrações" on public.integrations
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Usuário apaga as próprias integrações" on public.integrations
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Usuário lê as próprias chaves" on public.integration_keys
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Usuário cria as próprias chaves" on public.integration_keys
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Usuário revoga as próprias chaves" on public.integration_keys
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "Usuário lê as próprias turmas" on public.school_classes
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Usuário apaga as próprias turmas" on public.school_classes
  for delete to authenticated using ((select auth.uid()) = user_id);
create policy "Usuário lê as próprias matrículas" on public.school_enrollments
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Usuário apaga as próprias matrículas" on public.school_enrollments
  for delete to authenticated using ((select auth.uid()) = user_id);
create policy "Usuário lê os próprios interessados" on public.school_leads
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Usuário apaga os próprios interessados" on public.school_leads
  for delete to authenticated using ((select auth.uid()) = user_id);
create policy "Usuário lê as próprias cobranças" on public.school_invoices
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Usuário apaga as próprias cobranças" on public.school_invoices
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Ingestão
-- ---------------------------------------------------------------------------

-- Porta de entrada da API de ingestão. É chamada sem sessão (papel anon), pela
-- rota /api/v1 do app, e por isso precisa ser SECURITY DEFINER: a autenticação
-- é a chave, conferida aqui pelo hash. Grava sempre na conta dona da chave.
-- Os registros já chegam validados e sem campos de identificação.
create function public.ingest_records(p_key text, p_dataset text, p_records jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_key record;
  v_count integer := 0;
begin
  select k.id, k.integration_id, k.user_id
    into v_key
  from public.integration_keys k
  join public.integrations i on i.id = k.integration_id
  where k.key_hash = encode(sha256(convert_to(coalesce(p_key, ''), 'UTF8')), 'hex')
    and k.revoked_at is null
    and i.status = 'ativa';

  if not found then
    return jsonb_build_object('ok', false, 'error', 'chave_invalida');
  end if;
  if jsonb_typeof(p_records) is distinct from 'array' or jsonb_array_length(p_records) > 1000 then
    return jsonb_build_object('ok', false, 'error', 'lote_invalido');
  end if;

  if p_dataset = 'turmas' then
    insert into public.school_classes (user_id, integration_id, external_id, school_year, stage, grade, name, shift, capacity)
    select v_key.user_id, v_key.integration_id, r.id, r.ano_letivo, r.etapa, coalesce(r.serie, ''), coalesce(r.nome, ''), coalesce(r.turno, ''), r.vagas
    from jsonb_to_recordset(p_records) as r (id text, ano_letivo smallint, etapa text, serie text, nome text, turno text, vagas integer)
    on conflict (integration_id, external_id) do update set
      school_year = excluded.school_year, stage = excluded.stage, grade = excluded.grade, name = excluded.name,
      shift = excluded.shift, capacity = excluded.capacity, updated_at = now();
  elsif p_dataset = 'matriculas' then
    insert into public.school_enrollments (user_id, integration_id, external_id, class_external_id, school_year, stage, grade, shift, status, enrolled_at, left_at)
    select v_key.user_id, v_key.integration_id, r.id, r.turma_id, r.ano_letivo, r.etapa, coalesce(r.serie, ''), coalesce(r.turno, ''), r.situacao, r.data_matricula, r.data_saida
    from jsonb_to_recordset(p_records) as r (id text, turma_id text, ano_letivo smallint, etapa text, serie text, turno text, situacao text, data_matricula date, data_saida date)
    on conflict (integration_id, external_id) do update set
      class_external_id = excluded.class_external_id, school_year = excluded.school_year, stage = excluded.stage,
      grade = excluded.grade, shift = excluded.shift, status = excluded.status, enrolled_at = excluded.enrolled_at,
      left_at = excluded.left_at, updated_at = now();
  elsif p_dataset = 'interessados' then
    insert into public.school_leads (user_id, integration_id, external_id, stage, grade, source, status, created_on, visited_on, enrolled_on, lost_reason)
    select v_key.user_id, v_key.integration_id, r.id, coalesce(r.etapa, ''), coalesce(r.serie, ''), coalesce(r.origem, ''), r.situacao, r.criado_em, r.visitou_em, r.matriculou_em, coalesce(r.motivo_perda, '')
    from jsonb_to_recordset(p_records) as r (id text, etapa text, serie text, origem text, situacao text, criado_em date, visitou_em date, matriculou_em date, motivo_perda text)
    on conflict (integration_id, external_id) do update set
      stage = excluded.stage, grade = excluded.grade, source = excluded.source, status = excluded.status,
      created_on = excluded.created_on, visited_on = excluded.visited_on, enrolled_on = excluded.enrolled_on,
      lost_reason = excluded.lost_reason, updated_at = now();
  elsif p_dataset = 'cobrancas' then
    insert into public.school_invoices (user_id, integration_id, external_id, enrollment_external_id, reference_month, amount, discount, status, due_date, paid_at)
    select v_key.user_id, v_key.integration_id, r.id, r.matricula_id, r.competencia, r.valor, coalesce(r.desconto, 0), r.situacao, r.vencimento, r.pago_em
    from jsonb_to_recordset(p_records) as r (id text, matricula_id text, competencia date, valor numeric, desconto numeric, situacao text, vencimento date, pago_em date)
    on conflict (integration_id, external_id) do update set
      enrollment_external_id = excluded.enrollment_external_id, reference_month = excluded.reference_month,
      amount = excluded.amount, discount = excluded.discount, status = excluded.status, due_date = excluded.due_date,
      paid_at = excluded.paid_at, updated_at = now();
  else
    return jsonb_build_object('ok', false, 'error', 'conjunto_desconhecido');
  end if;

  get diagnostics v_count = row_count;
  update public.integrations
    set last_received_at = now(), records_received = records_received + v_count
    where id = v_key.integration_id;
  update public.integration_keys set last_used_at = now() where id = v_key.id;

  return jsonb_build_object('ok', true, 'gravados', v_count);
end;
$$;

revoke execute on function public.ingest_records(text, text, jsonb) from public;
grant execute on function public.ingest_records(text, text, jsonb) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Resumo dos dados da instituição
-- ---------------------------------------------------------------------------

-- Tudo o que o app e o assistente leem dos dados integrados, já agregado.
-- SECURITY INVOKER: roda com o RLS de quem chama, então só enxerga a própria conta.
create function public.school_data_summary()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with year as (
    select max(school_year) as y from public.school_enrollments
  ),
  occupancy as (
    select c.external_id, c.name, c.stage, c.grade, c.shift, c.capacity,
      count(e.external_id) filter (where e.status = 'ativa') as active
    from public.school_classes c
    left join public.school_enrollments e
      on e.integration_id = c.integration_id and e.class_external_id = c.external_id and e.school_year = c.school_year
    where c.school_year = (select max(school_year) from public.school_classes)
    group by c.integration_id, c.external_id, c.name, c.stage, c.grade, c.shift, c.capacity
  )
  select jsonb_build_object(
    'registros', jsonb_build_object(
      'turmas', (select count(*) from public.school_classes),
      'matriculas', (select count(*) from public.school_enrollments),
      'interessados', (select count(*) from public.school_leads),
      'cobrancas', (select count(*) from public.school_invoices)
    ),
    'atualizado_em', (
      select max(t) from (
        select max(updated_at) as t from public.school_classes union all
        select max(updated_at) from public.school_enrollments union all
        select max(updated_at) from public.school_leads union all
        select max(updated_at) from public.school_invoices
      ) all_updates
    ),
    'ano_letivo', (select y from year),
    'matriculas_por_ano', coalesce((
      select jsonb_agg(row_to_json(t) order by t.ano)
      from (
        select school_year as ano,
          count(*) filter (where status = 'ativa') as ativas,
          count(*) filter (where status in ('cancelada', 'transferida', 'trancada')) as saidas,
          count(*) as total
        from public.school_enrollments group by school_year
      ) t
    ), '[]'::jsonb),
    'matriculas_por_etapa', coalesce((
      select jsonb_agg(row_to_json(t) order by t.ativas desc)
      from (
        select stage as etapa, shift as turno, count(*) filter (where status = 'ativa') as ativas
        from public.school_enrollments where school_year = (select y from year)
        group by stage, shift
      ) t
    ), '[]'::jsonb),
    'turmas', coalesce((
      select jsonb_agg(row_to_json(t) order by t.ocupacao nulls last)
      from (
        select name as nome, stage as etapa, grade as serie, shift as turno, capacity as vagas, active as ativas,
          case when capacity > 0 then round(active::numeric / capacity * 100, 1) end as ocupacao
        from occupancy
        order by case when capacity > 0 then active::numeric / capacity end nulls last
        limit 80
      ) t
    ), '[]'::jsonb),
    'funil_por_situacao', coalesce((
      select jsonb_agg(row_to_json(t)) from (
        select status as situacao, count(*) as total from public.school_leads
        where created_on >= current_date - interval '12 months' group by status
      ) t
    ), '[]'::jsonb),
    'funil_por_origem', coalesce((
      select jsonb_agg(row_to_json(t) order by t.total desc) from (
        select coalesce(nullif(source, ''), 'sem origem') as origem, count(*) as total,
          count(*) filter (where status in ('visitou', 'matriculado')) as visitaram,
          count(*) filter (where status = 'matriculado') as matriculados
        from public.school_leads
        where created_on >= current_date - interval '12 months'
        group by 1 order by count(*) desc limit 12
      ) t
    ), '[]'::jsonb),
    'funil_por_mes', coalesce((
      select jsonb_agg(row_to_json(t) order by t.mes) from (
        select to_char(date_trunc('month', created_on), 'YYYY-MM') as mes, count(*) as novos,
          count(*) filter (where status = 'matriculado') as matriculados
        from public.school_leads
        where created_on >= date_trunc('month', current_date) - interval '11 months'
        group by 1
      ) t
    ), '[]'::jsonb),
    'financeiro_por_mes', coalesce((
      select jsonb_agg(row_to_json(t) order by t.competencia) from (
        select to_char(reference_month, 'YYYY-MM') as competencia,
          sum(amount - discount) filter (where status <> 'cancelada') as faturado,
          sum(amount - discount) filter (where status = 'paga') as recebido,
          sum(amount - discount) filter (where status = 'atrasada') as em_atraso,
          sum(discount) filter (where status <> 'cancelada') as descontos,
          count(*) filter (where status = 'atrasada') as cobrancas_em_atraso
        from public.school_invoices
        where reference_month >= date_trunc('month', current_date) - interval '11 months'
        group by reference_month
      ) t
    ), '[]'::jsonb)
  );
$$;

revoke execute on function public.school_data_summary() from public, anon;
grant execute on function public.school_data_summary() to authenticated;
