-- Liga a ficha da instituição à escola no Censo Escolar.
--
-- O código INEP (8 dígitos) deixa a leitura de concorrência partir do endereço
-- da própria escola e mostra a matrícula oficial dela. É opcional: sem ele, a
-- leitura fica no município. A coluna herda as políticas de RLS da tabela
-- (cada usuário só lê e altera a própria ficha).

alter table public.institution_profiles
  add column if not exists inep_code text;

alter table public.institution_profiles
  drop constraint if exists institution_profiles_inep_code_check;

alter table public.institution_profiles
  add constraint institution_profiles_inep_code_check
  check (inep_code is null or inep_code ~ '^[0-9]{8}$');

comment on column public.institution_profiles.inep_code is
  'Código INEP da escola no Censo Escolar, escolhido pelo usuário. Opcional.';
