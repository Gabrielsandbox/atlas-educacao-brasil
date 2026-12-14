create table if not exists agent_memory (
  user_id text primary key,
  facts text not null default '[]',
  priorities text not null default '[]',
  open_questions text not null default '[]',
  turns integer not null default 0,
  updated_at timestamptz not null default now()
);
