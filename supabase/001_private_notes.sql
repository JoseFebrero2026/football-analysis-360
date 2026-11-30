-- Football Analysis 360: initial private notes schema. Apply in Supabase SQL Editor.
-- No data or credentials in this migration. Test access before production use.
begin;
create table if not exists public.fa360_notes (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  section_key text not null check (char_length(section_key) between 1 and 120),
  content text not null default '',
  updated_at timestamptz not null default now(),
  primary key(user_id, section_key)
);
alter table public.fa360_notes enable row level security;
revoke all on public.fa360_notes from public, anon, authenticated;
grant select, insert, update, delete on public.fa360_notes to authenticated;
create policy fa360_read_own on public.fa360_notes for select to authenticated using ((select auth.uid()) = user_id);
create policy fa360_insert_own on public.fa360_notes for insert to authenticated with check ((select auth.uid()) = user_id);
create policy fa360_update_own on public.fa360_notes for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy fa360_delete_own on public.fa360_notes for delete to authenticated using ((select auth.uid()) = user_id);
commit;
-- Create a user via the dashboard and disable public signups for a personal workspace.
-- Verify unauthenticated access is denied and two distinct accounts cannot see each other's rows.
-- Private file storage and conflict handling require separate implementation.
