-- Assistente: controle de gasto de tokens e consulta aos dados integrados.
--
-- Cada pergunta reserva um valor antes de chamar o modelo e é fechada com os
-- tokens que a API devolveu. Se o fechamento falhar, a reserva fica: o erro é
-- contar a mais, nunca a menos.
--
-- O app só tem a chave publicável, então tudo que o servidor grava o usuário
-- também conseguiria gravar pela API. Por isso as duas funções de escrita
-- exigem um segredo que só o servidor conhece (Vault: ai_usage_secret). Sem
-- ele ninguém consegue inflar o gasto global nem apagar o próprio.

-- Limites ---------------------------------------------------------------------

create table public.ai_limits (
  id boolean primary key default true check (id),
  user_monthly_usd numeric(10, 2) not null default 10 check (user_monthly_usd >= 0),
  global_monthly_usd numeric(10, 2) not null default 100 check (global_monthly_usd >= 0),
  user_daily_requests integer not null default 80 check (user_daily_requests >= 0),
  updated_at timestamptz not null default now()
);

comment on table public.ai_limits is 'Linha única com os tetos do assistente: gasto mensal por conta, gasto mensal de todas as contas e perguntas por dia.';

insert into public.ai_limits default values;

alter table public.ai_limits enable row level security;
revoke all on table public.ai_limits from anon, authenticated;

-- Uso -------------------------------------------------------------------------

create table public.ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  thread_id uuid,
  model text not null,
  status text not null default 'pendente' check (status in ('pendente', 'ok', 'erro', 'recusa')),
  requests smallint not null default 0 check (requests >= 0),
  input_tokens integer not null default 0 check (input_tokens >= 0),
  output_tokens integer not null default 0 check (output_tokens >= 0),
  cache_read_tokens integer not null default 0 check (cache_read_tokens >= 0),
  cache_write_tokens integer not null default 0 check (cache_write_tokens >= 0),
  cost_usd numeric(12, 6) not null check (cost_usd >= 0),
  created_at timestamptz not null default now(),
  finished_at timestamptz
);

create index ai_usage_user_id_idx on public.ai_usage (user_id, created_at);
create index ai_usage_created_at_idx on public.ai_usage (created_at);

comment on table public.ai_usage is 'Uma linha por pergunta ao assistente, com os tokens e o custo em dólar. Só as funções ai_usage_* gravam.';
comment on column public.ai_usage.requests is 'Chamadas ao modelo nesta pergunta (uma por rodada de consulta).';
comment on column public.ai_usage.cost_usd is 'Enquanto pendente, é a reserva. Depois, o custo calculado pelos tokens.';

alter table public.ai_usage enable row level security;
revoke all on table public.ai_usage from anon, authenticated;

-- Segredo do servidor ---------------------------------------------------------

create function public.verify_ai_secret(candidate text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from vault.decrypted_secrets
    where name = 'ai_usage_secret'
      and decrypted_secret = candidate
  );
$$;

revoke execute on function public.verify_ai_secret(text) from public, anon, authenticated;

-- Estado de uma conta ---------------------------------------------------------

create function public.ai_usage_state(p_user uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with bounds as (
    select
      date_trunc('month', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo' as month_start,
      date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo' as day_start
  ),
  mine as (
    select
      coalesce(sum(u.cost_usd), 0) as cost,
      count(u.id) as questions,
      coalesce(sum(u.input_tokens + u.cache_read_tokens + u.cache_write_tokens), 0) as tokens_in,
      coalesce(sum(u.output_tokens), 0) as tokens_out,
      count(u.id) filter (where u.created_at >= b.day_start) as today
    from bounds b
    left join public.ai_usage u on u.user_id = p_user and u.created_at >= b.month_start
    group by b.day_start
  ),
  everyone as (
    select coalesce(sum(u.cost_usd), 0) as cost
    from bounds b
    left join public.ai_usage u on u.created_at >= b.month_start
  )
  select jsonb_build_object(
    'percentual', case when l.user_monthly_usd > 0 then least(round(100 * m.cost / l.user_monthly_usd, 1), 100) else 100 end,
    'perguntas', m.questions,
    'perguntas_hoje', m.today,
    'limite_diario', l.user_daily_requests,
    'tokens_entrada', m.tokens_in,
    'tokens_saida', m.tokens_out,
    'renova_em', (select (month_start + interval '1 month') from bounds),
    'liberado', m.cost < l.user_monthly_usd and e.cost < l.global_monthly_usd and m.today < l.user_daily_requests,
    'motivo', case
      when m.cost >= l.user_monthly_usd then 'limite_mensal'
      when m.today >= l.user_daily_requests then 'limite_diario'
      when e.cost >= l.global_monthly_usd then 'limite_global'
      else null
    end
  )
  from mine m, everyone e, public.ai_limits l;
$$;

revoke execute on function public.ai_usage_state(uuid) from public, anon, authenticated;

-- O que o app mostra à própria conta: percentual e contagens, sem valor em dólar.
create function public.ai_usage_summary()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select public.ai_usage_state((select auth.uid()));
$$;

revoke execute on function public.ai_usage_summary() from public, anon;
grant execute on function public.ai_usage_summary() to authenticated;

-- Abre uma pergunta: confere o segredo e os limites, e grava a reserva.
create function public.ai_usage_begin(p_secret text, p_thread uuid, p_model text, p_reserve numeric)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_state jsonb;
  v_id bigint;
begin
  if v_user is null then
    return jsonb_build_object('ok', false, 'error', 'sem_sessao');
  end if;
  if not public.verify_ai_secret(p_secret) then
    return jsonb_build_object('ok', false, 'error', 'segredo_invalido');
  end if;

  -- Duas perguntas simultâneas da mesma conta não passam juntas pelo limite.
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));

  v_state := public.ai_usage_state(v_user);
  if not (v_state ->> 'liberado')::boolean then
    return jsonb_build_object('ok', false, 'error', v_state ->> 'motivo', 'uso', v_state);
  end if;

  insert into public.ai_usage (user_id, thread_id, model, cost_usd)
  values (v_user, p_thread, left(coalesce(p_model, ''), 80), greatest(coalesce(p_reserve, 0), 0))
  returning id into v_id;

  return jsonb_build_object('ok', true, 'id', v_id);
end;
$$;

revoke execute on function public.ai_usage_begin(text, uuid, text, numeric) from public, anon;
grant execute on function public.ai_usage_begin(text, uuid, text, numeric) to authenticated;

-- Fecha a pergunta com os tokens reais. Devolve o estado da conta já atualizado.
create function public.ai_usage_finish(
  p_secret text,
  p_id bigint,
  p_status text,
  p_model text,
  p_requests integer,
  p_input integer,
  p_output integer,
  p_cache_read integer,
  p_cache_write integer,
  p_cost numeric
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
begin
  if v_user is null or not public.verify_ai_secret(p_secret) then
    return jsonb_build_object('ok', false);
  end if;

  update public.ai_usage
  set status = case when p_status in ('ok', 'erro', 'recusa') then p_status else 'erro' end,
      model = left(coalesce(nullif(p_model, ''), model), 80),
      requests = least(greatest(coalesce(p_requests, 0), 0), 100),
      input_tokens = greatest(coalesce(p_input, 0), 0),
      output_tokens = greatest(coalesce(p_output, 0), 0),
      cache_read_tokens = greatest(coalesce(p_cache_read, 0), 0),
      cache_write_tokens = greatest(coalesce(p_cache_write, 0), 0),
      cost_usd = greatest(coalesce(p_cost, 0), 0),
      finished_at = now()
  where id = p_id
    and user_id = v_user
    and status = 'pendente';

  return jsonb_build_object('ok', found, 'uso', public.ai_usage_state(v_user));
end;
$$;

revoke execute on function public.ai_usage_finish(text, bigint, text, text, integer, integer, integer, integer, integer, numeric) from public, anon;
grant execute on function public.ai_usage_finish(text, bigint, text, text, integer, integer, integer, integer, integer, numeric) to authenticated;

-- Consulta aos dados integrados -----------------------------------------------
--
-- O assistente pede um corte (conjunto, até três dimensões, filtros de
-- igualdade) e recebe contagens e somas. SECURITY INVOKER: o RLS limita à
-- conta de quem pergunta. Dimensões e medidas saem de uma lista fixa; o que
-- vem do modelo só entra como chave dessa lista ou como literal (%L).

create function public.school_data_query(p_dataset text, p_group_by text[] default '{}', p_filters jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  v_from text;
  v_dims jsonb;
  v_measures text;
  v_select text := '';
  v_group text := '';
  v_where text := 'true';
  v_seen text[] := '{}';
  v_key text;
  v_value text;
  v_expr text;
  v_rows jsonb;
begin
  case p_dataset
    when 'turmas' then
      v_from := 'public.school_classes t';
      v_dims := jsonb_build_object(
        'ano_letivo', 't.school_year::text', 'etapa', 't.stage', 'serie', 't.grade', 'turno', 't.shift', 'turma', 't.name');
      v_measures := 'count(*) as turmas, coalesce(sum(t.capacity), 0) as vagas';
    when 'matriculas' then
      v_from := 'public.school_enrollments t left join public.school_classes c on c.integration_id = t.integration_id and c.external_id = t.class_external_id';
      v_dims := jsonb_build_object(
        'ano_letivo', 't.school_year::text', 'etapa', 't.stage', 'serie', 't.grade', 'turno', 't.shift', 'situacao', 't.status',
        'turma', 'coalesce(nullif(c.name, ''''), t.class_external_id, '''')',
        'mes_entrada', 'coalesce(to_char(t.enrolled_at, ''YYYY-MM''), '''')',
        'mes_saida', 'coalesce(to_char(t.left_at, ''YYYY-MM''), '''')');
      v_measures := 'count(*) as matriculas';
    when 'interessados' then
      v_from := 'public.school_leads t';
      v_dims := jsonb_build_object(
        'etapa', 't.stage', 'serie', 't.grade', 'origem', 't.source', 'situacao', 't.status',
        'mes', 'to_char(t.created_on, ''YYYY-MM'')', 'motivo_perda', 't.lost_reason');
      v_measures := 'count(*) as interessados, count(*) filter (where t.status in (''visitou'', ''matriculado'')) as visitaram, '
        || 'count(*) filter (where t.status = ''matriculado'') as matricularam, count(*) filter (where t.status = ''perdido'') as perdidos';
    when 'cobrancas' then
      v_from := 'public.school_invoices t '
        || 'left join public.school_enrollments e on e.integration_id = t.integration_id and e.external_id = t.enrollment_external_id '
        || 'left join public.school_classes c on c.integration_id = e.integration_id and c.external_id = e.class_external_id';
      v_dims := jsonb_build_object(
        'mes', 'to_char(t.reference_month, ''YYYY-MM'')', 'situacao', 't.status',
        'etapa', 'coalesce(e.stage, '''')', 'serie', 'coalesce(e.grade, '''')', 'turno', 'coalesce(e.shift, '''')',
        'turma', 'coalesce(nullif(c.name, ''''), e.class_external_id, '''')');
      v_measures := 'count(*) as cobrancas, '
        || 'coalesce(sum(t.amount - t.discount) filter (where t.status <> ''cancelada''), 0) as faturado, '
        || 'coalesce(sum(t.amount - t.discount) filter (where t.status = ''paga''), 0) as recebido, '
        || 'coalesce(sum(t.amount - t.discount) filter (where t.status = ''atrasada''), 0) as em_atraso, '
        || 'coalesce(sum(t.discount) filter (where t.status <> ''cancelada''), 0) as descontos';
    else
      return jsonb_build_object('erro', 'conjunto_desconhecido', 'conjuntos', jsonb_build_array('turmas', 'matriculas', 'interessados', 'cobrancas'));
  end case;

  foreach v_key in array coalesce(p_group_by, '{}') loop
    v_expr := v_dims ->> v_key;
    if v_expr is null then
      return jsonb_build_object('erro', 'dimensao_desconhecida', 'dimensao', v_key,
        'dimensoes', (select jsonb_agg(k order by k) from jsonb_object_keys(v_dims) k));
    end if;
    continue when v_key = any (v_seen);
    if cardinality(v_seen) >= 3 then
      return jsonb_build_object('erro', 'dimensoes_demais', 'maximo', 3);
    end if;
    v_seen := v_seen || v_key;
    v_select := v_select || format('%s as %I, ', v_expr, v_key);
    v_group := v_group || case when v_group = '' then '' else ', ' end || v_expr;
  end loop;

  for v_key, v_value in select key, value from jsonb_each_text(coalesce(p_filters, '{}'::jsonb)) loop
    v_expr := v_dims ->> v_key;
    if v_expr is null then
      return jsonb_build_object('erro', 'filtro_desconhecido', 'filtro', v_key,
        'dimensoes', (select jsonb_agg(k order by k) from jsonb_object_keys(v_dims) k));
    end if;
    v_where := v_where || format(' and %s = %L', v_expr, v_value);
  end loop;

  execute format(
    'select coalesce(jsonb_agg(to_jsonb(q)), ''[]''::jsonb) from (select %s%s from %s where %s %s order by %s limit 200) q',
    v_select,
    v_measures,
    v_from,
    v_where,
    case when v_group = '' then '' else 'group by ' || v_group end,
    case when v_group = '' then '1' else v_group end
  ) into v_rows;

  return jsonb_build_object('conjunto', p_dataset, 'linhas', v_rows, 'maximo_de_linhas', 200);
end;
$$;

revoke execute on function public.school_data_query(text, text[], jsonb) from public, anon;
grant execute on function public.school_data_query(text, text[], jsonb) to authenticated;
