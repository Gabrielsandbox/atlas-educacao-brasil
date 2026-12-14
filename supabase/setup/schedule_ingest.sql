-- Agenda a ingestão do feed. Rode uma vez por projeto, depois das migrations e
-- do deploy da Edge Function ingest-feed. Troque <project-ref> pelo ref do projeto.
--
-- Fica fora das migrations porque depende do ambiente (URL do projeto) e cria
-- um segredo que não pode ir para o repositório.

create extension if not exists pg_cron;
-- No schema extensions: o verificador de segurança do Supabase reclama de extensões em public.
create extension if not exists pg_net with schema extensions;

-- URL do projeto e segredo da chamada, guardados no Vault.
select vault.create_secret('https://<project-ref>.supabase.co', 'project_url')
where not exists (select 1 from vault.secrets where name = 'project_url');

select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'ingest_feed_secret')
where not exists (select 1 from vault.secrets where name = 'ingest_feed_secret');

-- A cada 20 minutos.
select cron.schedule(
  'ingest-feed',
  '*/20 * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
      || '/functions/v1/ingest-feed',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-ingest-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'ingest_feed_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
  $$
);
