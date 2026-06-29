-- File processing history & artifacts

create type file_process_status as enum ('pending', 'processing', 'succeeded', 'failed');
create type file_process_artifact_type as enum ('source', 'redacted', 'report');
create type file_storage_provider as enum ('gcs', 'aliyun');

create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$ language plpgsql;

create table file_process_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade not null,
  file_name text not null,
  file_size_bytes bigint,
  page_count integer,
  rule_name text,
  status file_process_status not null default 'processing',
  total_sensitive_count integer not null default 0 check (total_sensitive_count >= 0),
  processed_at timestamp with time zone not null default timezone('utc'::text, now()),
  editor_state jsonb,
  metadata jsonb not null default '{}'::jsonb,
  parent_history_id uuid references file_process_history(id) on delete set null,
  deleted_at timestamp with time zone,
  created_at timestamp with time zone not null default timezone('utc'::text, now()),
  updated_at timestamp with time zone not null default timezone('utc'::text, now())
);

create trigger file_process_history_set_updated_at
before update on file_process_history
for each row
execute procedure public.set_updated_at();

create index file_process_history_user_processed_at_idx
  on file_process_history (user_id, processed_at desc);

create index file_process_history_file_name_search_idx
  on file_process_history
  using gin (to_tsvector('simple', coalesce(file_name, '')));

alter table file_process_history enable row level security;

create policy "Users can view their file history"
  on file_process_history
  for select
  using (auth.uid() = user_id and deleted_at is null);

create policy "Users can insert file history"
  on file_process_history
  for insert
  with check (auth.uid() = user_id);

create policy "Users can update their file history"
  on file_process_history
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their file history"
  on file_process_history
  for delete
  using (auth.uid() = user_id);

create table file_process_artifacts (
  id uuid primary key default gen_random_uuid(),
  history_id uuid references file_process_history(id) on delete cascade not null,
  artifact_type file_process_artifact_type not null,
  storage_provider file_storage_provider not null,
  storage_bucket text not null,
  storage_path text not null,
  file_size_bytes bigint,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamp with time zone not null default timezone('utc'::text, now()),
  updated_at timestamp with time zone not null default timezone('utc'::text, now())
);

create unique index file_process_artifacts_history_type_key
  on file_process_artifacts (history_id, artifact_type);

create trigger file_process_artifacts_set_updated_at
before update on file_process_artifacts
for each row
execute procedure public.set_updated_at();

alter table file_process_artifacts enable row level security;

create policy "Users can view their file artifacts"
  on file_process_artifacts
  for select
  using (
    exists (
      select 1
      from file_process_history fph
      where fph.id = history_id
        and fph.user_id = auth.uid()
        and fph.deleted_at is null
    )
  );

create policy "Users can insert file artifacts"
  on file_process_artifacts
  for insert
  with check (
    exists (
      select 1
      from file_process_history fph
      where fph.id = history_id
        and fph.user_id = auth.uid()
    )
  );

create policy "Users can update their file artifacts"
  on file_process_artifacts
  for update
  using (
    exists (
      select 1
      from file_process_history fph
      where fph.id = history_id
        and fph.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from file_process_history fph
      where fph.id = history_id
        and fph.user_id = auth.uid()
    )
  );

create policy "Users can delete their file artifacts"
  on file_process_artifacts
  for delete
  using (
    exists (
      select 1
      from file_process_history fph
      where fph.id = history_id
        and fph.user_id = auth.uid()
    )
  );

create function get_history_stats()
returns table(total_files bigint, total_sensitive bigint)
language sql
security definer
set search_path = public
as $$
  select
    count(*)::bigint as total_files,
    coalesce(sum(total_sensitive_count), 0)::bigint as total_sensitive
  from file_process_history
  where user_id = auth.uid()
    and deleted_at is null;
$$;

grant execute on function get_history_stats() to authenticated;

