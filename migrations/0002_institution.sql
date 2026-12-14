create table if not exists institution_profiles (
  user_id text primary key,
  segment text not null,
  institution_name text not null,
  teaching_level text not null default '',
  role_title text not null default '',
  city text not null default '',
  state text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists plan_intents (
  user_id text primary key,
  plan_code text not null,
  billing_interval text not null,
  status text not null default 'aguardando_provedor',
  updated_at timestamptz not null default now()
);
