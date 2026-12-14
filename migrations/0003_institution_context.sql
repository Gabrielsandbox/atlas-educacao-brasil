alter table institution_profiles
  add column if not exists address text not null default '',
  add column if not exists neighborhood text not null default '',
  add column if not exists courses text not null default '',
  add column if not exists hours text not null default '',
  add column if not exists shifts text not null default '',
  add column if not exists dependence text not null default '',
  add column if not exists enrollment text not null default '',
  add column if not exists tuition text not null default '',
  add column if not exists occupancy text not null default '';
