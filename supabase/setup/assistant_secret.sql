-- Liga o servidor do app ao controle de gasto do assistente.
--
-- 1. Gere um segredo e ponha em AI_USAGE_SECRET (.env.local e Vercel):
--      openssl rand -hex 32
-- 2. Calcule o SHA-256 dele, sem quebra de linha:
--      printf '%s' "$AI_USAGE_SECRET" | sha256sum
-- 3. Grave o hash aqui. O segredo em si nunca entra no banco.

update public.ai_limits set server_secret_hash = '<sha256 em hexadecimal>', updated_at = now();

-- Tetos do assistente (valores em dólar, por mês; perguntas por dia e por conta):
-- update public.ai_limits set user_monthly_usd = 10, global_monthly_usd = 100, user_daily_requests = 80, updated_at = now();

-- Gasto do mês por conta, para o dono acompanhar:
-- select u.user_id, count(*) as perguntas, sum(u.input_tokens + u.cache_read_tokens + u.cache_write_tokens) as tokens_entrada,
--        sum(u.output_tokens) as tokens_saida, round(sum(u.cost_usd), 2) as custo_usd
-- from public.ai_usage u
-- where u.created_at >= date_trunc('month', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo'
-- group by u.user_id order by custo_usd desc;
