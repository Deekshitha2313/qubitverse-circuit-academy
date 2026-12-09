create type public.app_role as enum ('student', 'instructor');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Learner',
  created_at timestamptz not null default now()
);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create policy "Users read own roles" on public.user_roles for select to authenticated using (user_id = auth.uid());
create policy "Read own profile or instructor" on public.profiles for select to authenticated
  using (id = auth.uid() or public.has_role(auth.uid(), 'instructor'));
create policy "Update own profile" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create table public.module_progress (
  user_id uuid not null,
  module_id text not null,
  percent integer not null default 0 check (percent between 0 and 100),
  quiz_score integer,
  quiz_total integer,
  updated_at timestamptz not null default now(),
  primary key (user_id, module_id)
);
grant select, insert, update on public.module_progress to authenticated;
grant all on public.module_progress to service_role;
alter table public.module_progress enable row level security;
create policy "Read own progress or instructor" on public.module_progress for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'instructor'));
create policy "Insert own progress" on public.module_progress for insert to authenticated with check (user_id = auth.uid());
create policy "Update own progress" on public.module_progress for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create table public.challenge_results (
  user_id uuid not null,
  challenge_id text not null,
  category text not null,
  score integer not null default 0 check (score >= 0),
  max_score integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, challenge_id)
);
grant select, insert, update on public.challenge_results to authenticated;
grant all on public.challenge_results to service_role;
alter table public.challenge_results enable row level security;
create policy "Read own results or instructor" on public.challenge_results for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'instructor'));
create policy "Insert own results" on public.challenge_results for insert to authenticated with check (user_id = auth.uid());
create policy "Update own results" on public.challenge_results for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create table public.activity_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  kind text not null,
  label text not null,
  created_at timestamptz not null default now()
);
create index activity_log_user_created_idx on public.activity_log (user_id, created_at desc);
grant select, insert on public.activity_log to authenticated;
grant all on public.activity_log to service_role;
alter table public.activity_log enable row level security;
create policy "Read own activity or instructor" on public.activity_log for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'instructor'));
create policy "Insert own activity" on public.activity_log for insert to authenticated with check (user_id = auth.uid());

create table public.chat_threads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  title text not null default 'New conversation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index chat_threads_user_updated_idx on public.chat_threads (user_id, updated_at desc);
grant select, insert, update, delete on public.chat_threads to authenticated;
grant all on public.chat_threads to service_role;
alter table public.chat_threads enable row level security;
create policy "Own threads" on public.chat_threads for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.chat_threads(id) on delete cascade,
  user_id uuid not null,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);
create index chat_messages_thread_created_idx on public.chat_messages (thread_id, created_at);
grant select, insert, delete on public.chat_messages to authenticated;
grant all on public.chat_messages to service_role;
alter table public.chat_messages enable row level security;
create policy "Own messages" on public.chat_messages for all to authenticated
  using (user_id = auth.uid()) with check (
    user_id = auth.uid()
    and exists (select 1 from public.chat_threads t where t.id = thread_id and t.user_id = auth.uid())
  );

create table public.module_settings (
  module_id text primary key,
  published boolean not null default true,
  updated_at timestamptz not null default now()
);
grant select on public.module_settings to anon, authenticated;
grant insert, update on public.module_settings to authenticated;
grant all on public.module_settings to service_role;
alter table public.module_settings enable row level security;
create policy "Anyone reads module settings" on public.module_settings for select to anon, authenticated using (true);
create policy "Instructors insert module settings" on public.module_settings for insert to authenticated
  with check (public.has_role(auth.uid(), 'instructor'));
create policy "Instructors update module settings" on public.module_settings for update to authenticated
  using (public.has_role(auth.uid(), 'instructor')) with check (public.has_role(auth.uid(), 'instructor'));

insert into public.module_settings (module_id) values
  ('intro'), ('qubits'), ('superposition'), ('entanglement'), ('gates'), ('circuits'), ('measurement'), ('algorithms');

revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'name', ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Learner'
    )
  )
  on conflict (id) do nothing;
  insert into public.user_roles (user_id, role) values (new.id, 'student')
  on conflict (user_id, role) do nothing;
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.get_leaderboard()
returns table (display_name text, score bigint, is_me boolean)
language sql stable security definer set search_path = public as $$
  select p.display_name,
         coalesce(c.total, 0) + coalesce(m.total, 0) as score,
         p.id = auth.uid() as is_me
  from public.profiles p
  left join (select user_id, sum(score) as total from public.challenge_results group by user_id) c on c.user_id = p.id
  left join (select user_id, sum(coalesce(quiz_score, 0)) * 10 as total from public.module_progress group by user_id) m on m.user_id = p.id
  where coalesce(c.total, 0) + coalesce(m.total, 0) > 0
  order by score desc
  limit 20
$$;
revoke execute on function public.get_leaderboard() from public, anon;
grant execute on function public.get_leaderboard() to authenticated, service_role;