create table if not exists unstuck_state (
  workspace_id uuid primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists unstuck_audit (
  id bigint generated always as identity primary key,
  workspace_id uuid not null,
  action text not null,
  at timestamptz not null default now()
);
create index if not exists unstuck_audit_ws on unstuck_audit (workspace_id);
alter table unstuck_state enable row level security;
alter table unstuck_audit enable row level security;
create or replace function unstuck_block_change() returns trigger language plpgsql as $$
begin raise exception 'unstuck_audit is append-only'; end $$;
drop trigger if exists unstuck_audit_locked on unstuck_audit;
create trigger unstuck_audit_locked before update or delete on unstuck_audit
for each row execute function unstuck_block_change();
