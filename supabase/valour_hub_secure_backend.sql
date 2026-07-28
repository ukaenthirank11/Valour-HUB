-- Valour HUB shared backend
-- Run through a Supabase migration. All public tables use RLS.

create extension if not exists pgcrypto with schema extensions;

alter table public.profiles
  add column if not exists auth_user_id uuid unique references auth.users(id) on delete cascade;

alter table public.tasks
  add column if not exists client_id text,
  add column if not exists client_name text;

create table if not exists public.hub_records (
  id text primary key,
  collection text not null,
  payload jsonb not null default '{}'::jsonb,
  owner_id text,
  client_id text,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists hub_records_collection_idx
  on public.hub_records (collection, updated_at desc);
create index if not exists hub_records_owner_idx
  on public.hub_records (owner_id, collection);
create index if not exists hub_records_client_idx
  on public.hub_records (client_id, collection);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id text,
  action text not null,
  entity_type text not null,
  entity_id text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_logs_created_idx
  on public.audit_logs (created_at desc);

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create or replace function private.current_profile_id()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.user_id
  from public.profiles p
  where p.auth_user_id = (select auth.uid())
  limit 1
$$;

create or replace function private.current_profile_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles p
  where p.auth_user_id = (select auth.uid())
  limit 1
$$;

create or replace function private.is_leadership()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select private.current_profile_role()) in
      ('admin', 'manager', 'founder', 'cofounder', 'md'),
    false
  )
$$;

revoke all on function private.current_profile_id() from public;
revoke all on function private.current_profile_role() from public;
revoke all on function private.is_leadership() from public;
grant execute on function private.current_profile_id() to authenticated;
grant execute on function private.current_profile_role() to authenticated;
grant execute on function private.is_leadership() to authenticated;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists tasks_set_updated_at on public.tasks;
create trigger tasks_set_updated_at
before update on public.tasks
for each row execute function public.set_updated_at();

drop trigger if exists hub_records_set_updated_at on public.hub_records;
create trigger hub_records_set_updated_at
before update on public.hub_records
for each row execute function public.set_updated_at();

create or replace function public.protect_profile_security_fields()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not private.is_leadership() then
    new.auth_user_id := old.auth_user_id;
    new.user_id := old.user_id;
    new.username := old.username;
    new.role := old.role;
  end if;
  return new;
end
$$;

drop trigger if exists profiles_protect_security_fields on public.profiles;
create trigger profiles_protect_security_fields
before update on public.profiles
for each row execute function public.protect_profile_security_fields();

-- Create the four requested initial accounts in Supabase Auth. Passwords are
-- stored as bcrypt hashes by Postgres and are never returned to the browser.
do $$
declare
  account record;
  auth_id uuid;
begin
  for account in
    select *
    from (
      values
        ('10000000-0000-4000-8000-000000000001'::uuid, 'u-admin-001', 'Aswinsai_Valour-001', 'Aswinsai', 'admin', 'aswinsai@valourdigital.com', 'aswinsai_valour-001@login.valourhub.app'),
        ('10000000-0000-4000-8000-000000000002'::uuid, 'u-admin-002', 'Manikandan_Valour-002', 'Manikandan', 'admin', 'manikandan@valourdigital.com', 'manikandan_valour-002@login.valourhub.app'),
        ('10000000-0000-4000-8000-000000000003'::uuid, 'u-admin-003', 'Rifafathima_Valour-003', 'Rifafathima', 'admin', 'rifafathima@valourdigital.com', 'rifafathima_valour-003@login.valourhub.app'),
        ('10000000-0000-4000-8000-000000000004'::uuid, 'u-employee-004', 'UK_Valour-004', 'UK', 'employee', 'uk@valourdigital.com', 'uk_valour-004@login.valourhub.app')
    ) as seed(auth_id, user_id, username, full_name, app_role, contact_email, login_email)
  loop
    select id into auth_id
    from auth.users
    where lower(email) = lower(account.login_email)
    limit 1;

    if auth_id is null then
      auth_id := account.auth_id;
      insert into auth.users (
        instance_id,
        id,
        aud,
        role,
        email,
        encrypted_password,
        email_confirmed_at,
        raw_app_meta_data,
        raw_user_meta_data,
        created_at,
        updated_at,
        confirmation_token,
        recovery_token,
        email_change_token_new,
        email_change
      ) values (
        '00000000-0000-0000-0000-000000000000',
        auth_id,
        'authenticated',
        'authenticated',
        account.login_email,
        extensions.crypt('1234', extensions.gen_salt('bf')),
        now(),
        jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email')),
        jsonb_build_object('username', account.username, 'full_name', account.full_name),
        now(),
        now(),
        '',
        '',
        '',
        ''
      );

      insert into auth.identities (
        provider_id,
        user_id,
        identity_data,
        provider,
        last_sign_in_at,
        created_at,
        updated_at
      ) values (
        auth_id::text,
        auth_id,
        jsonb_build_object(
          'sub', auth_id::text,
          'email', account.login_email,
          'email_verified', true,
          'phone_verified', false
        ),
        'email',
        now(),
        now(),
        now()
      );
    end if;

    insert into public.profiles (
      auth_user_id,
      user_id,
      full_name,
      username,
      role,
      email,
      phone,
      photo
    ) values (
      auth_id,
      account.user_id,
      account.full_name,
      account.username,
      account.app_role,
      account.contact_email,
      '',
      ''
    )
    on conflict (username) do update set
      auth_user_id = excluded.auth_user_id,
      user_id = excluded.user_id,
      full_name = excluded.full_name,
      role = excluded.role,
      email = excluded.email,
      updated_at = now();
  end loop;
end
$$;

create or replace function public.admin_create_valour_user(
  p_username text,
  p_password text,
  p_full_name text,
  p_role text default 'employee',
  p_contact_email text default ''
)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  auth_id uuid := gen_random_uuid();
  profile_id text := 'u-' || replace(gen_random_uuid()::text, '-', '');
  login_email text;
  created_profile public.profiles;
begin
  if not private.is_leadership() then
    raise exception 'Administrator access is required';
  end if;
  if coalesce(length(trim(p_username)), 0) < 3 then
    raise exception 'Username is too short';
  end if;
  if coalesce(length(p_password), 0) < 4 then
    raise exception 'Password must contain at least 4 characters';
  end if;
  if p_role not in ('admin', 'manager', 'founder', 'cofounder', 'md', 'employee') then
    raise exception 'Invalid role';
  end if;
  if exists (select 1 from public.profiles where lower(username) = lower(trim(p_username))) then
    raise exception 'Username already exists';
  end if;

  login_email :=
    lower(regexp_replace(trim(p_username), '[^a-zA-Z0-9._-]+', '-', 'g'))
    || '@login.valourhub.app';

  insert into auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    recovery_token,
    email_change_token_new,
    email_change
  ) values (
    '00000000-0000-0000-0000-000000000000',
    auth_id,
    'authenticated',
    'authenticated',
    login_email,
    extensions.crypt(p_password, extensions.gen_salt('bf')),
    now(),
    jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email')),
    jsonb_build_object('username', trim(p_username), 'full_name', trim(p_full_name)),
    now(),
    now(),
    '',
    '',
    '',
    ''
  );

  insert into auth.identities (
    provider_id,
    user_id,
    identity_data,
    provider,
    last_sign_in_at,
    created_at,
    updated_at
  ) values (
    auth_id::text,
    auth_id,
    jsonb_build_object(
      'sub', auth_id::text,
      'email', login_email,
      'email_verified', true,
      'phone_verified', false
    ),
    'email',
    now(),
    now(),
    now()
  );

  insert into public.profiles (
    auth_user_id,
    user_id,
    full_name,
    username,
    role,
    email,
    phone,
    photo
  ) values (
    auth_id,
    profile_id,
    trim(p_full_name),
    trim(p_username),
    p_role,
    coalesce(p_contact_email, ''),
    '',
    ''
  )
  returning * into created_profile;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, payload)
  values (
    private.current_profile_id(),
    'create',
    'profile',
    created_profile.user_id,
    jsonb_build_object('username', created_profile.username, 'role', created_profile.role)
  );

  return created_profile;
end
$$;

create or replace function public.admin_reset_valour_password(
  p_username text,
  p_new_password text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_auth_id uuid;
begin
  if not private.is_leadership() then
    raise exception 'Administrator access is required';
  end if;
  if coalesce(length(p_new_password), 0) < 4 then
    raise exception 'Password must contain at least 4 characters';
  end if;

  select auth_user_id into target_auth_id
  from public.profiles
  where lower(username) = lower(trim(p_username))
  limit 1;

  if target_auth_id is null then
    raise exception 'User not found';
  end if;

  update auth.users
  set encrypted_password = extensions.crypt(p_new_password, extensions.gen_salt('bf')),
      updated_at = now()
  where id = target_auth_id;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, payload)
  values (
    private.current_profile_id(),
    'password-reset',
    'profile',
    target_auth_id::text,
    jsonb_build_object('username', trim(p_username))
  );

  return true;
end
$$;

revoke all on function public.admin_create_valour_user(text, text, text, text, text) from public;
revoke all on function public.admin_reset_valour_password(text, text) from public;
grant execute on function public.admin_create_valour_user(text, text, text, text, text) to authenticated;
grant execute on function public.admin_reset_valour_password(text, text) to authenticated;

-- Remove the original open anonymous policies.
do $$
declare
  policy_row record;
begin
  for policy_row in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in (
        'profiles',
        'tasks',
        'task_comments',
        'notifications',
        'attendance',
        'hub_records',
        'audit_logs'
      )
  loop
    execute format(
      'drop policy if exists %I on %I.%I',
      policy_row.policyname,
      policy_row.schemaname,
      policy_row.tablename
    );
  end loop;
end
$$;

alter table public.profiles enable row level security;
alter table public.tasks enable row level security;
alter table public.task_comments enable row level security;
alter table public.notifications enable row level security;
alter table public.attendance enable row level security;
alter table public.hub_records enable row level security;
alter table public.audit_logs enable row level security;

create policy profiles_select_authenticated
on public.profiles for select
to authenticated
using (private.current_profile_id() is not null);

create policy profiles_insert_leadership
on public.profiles for insert
to authenticated
with check (private.is_leadership());

create policy profiles_update_own_or_leadership
on public.profiles for update
to authenticated
using (
  auth_user_id = (select auth.uid())
  or private.is_leadership()
)
with check (
  auth_user_id = (select auth.uid())
  or private.is_leadership()
);

create policy profiles_delete_leadership
on public.profiles for delete
to authenticated
using (private.is_leadership());

create policy tasks_select_authorized
on public.tasks for select
to authenticated
using (
  private.is_leadership()
  or assignee_id = private.current_profile_id()
  or assigned_by_id = private.current_profile_id()
);

create policy tasks_insert_leadership
on public.tasks for insert
to authenticated
with check (
  private.is_leadership()
  and assigned_by_id = private.current_profile_id()
);

create policy tasks_update_authorized
on public.tasks for update
to authenticated
using (
  private.is_leadership()
  or assignee_id = private.current_profile_id()
)
with check (
  private.is_leadership()
  or assignee_id = private.current_profile_id()
);

create policy tasks_delete_leadership
on public.tasks for delete
to authenticated
using (private.is_leadership());

create policy task_comments_select_authorized
on public.task_comments for select
to authenticated
using (
  exists (
    select 1
    from public.tasks t
    where t.id = task_id
  )
);

create policy task_comments_insert_authorized
on public.task_comments for insert
to authenticated
with check (
  author_id = private.current_profile_id()
  and exists (
    select 1
    from public.tasks t
    where t.id = task_id
  )
);

create policy task_comments_update_authorized
on public.task_comments for update
to authenticated
using (
  author_id = private.current_profile_id()
  or private.is_leadership()
)
with check (
  author_id = private.current_profile_id()
  or private.is_leadership()
);

create policy task_comments_delete_authorized
on public.task_comments for delete
to authenticated
using (
  author_id = private.current_profile_id()
  or private.is_leadership()
);

create policy notifications_select_authorized
on public.notifications for select
to authenticated
using (
  private.is_leadership()
  or recipient_id is null
  or recipient_id = ''
  or recipient_id = private.current_profile_id()
);

create policy notifications_insert_authorized
on public.notifications for insert
to authenticated
with check (
  actor_id = private.current_profile_id()
  and (
    private.is_leadership()
    or recipient_id = private.current_profile_id()
  )
);

create policy notifications_update_authorized
on public.notifications for update
to authenticated
using (
  private.is_leadership()
  or recipient_id = private.current_profile_id()
)
with check (
  private.is_leadership()
  or recipient_id = private.current_profile_id()
);

create policy notifications_delete_leadership
on public.notifications for delete
to authenticated
using (private.is_leadership());

create policy attendance_select_authorized
on public.attendance for select
to authenticated
using (
  private.is_leadership()
  or user_id = private.current_profile_id()
);

create policy attendance_insert_own
on public.attendance for insert
to authenticated
with check (user_id = private.current_profile_id());

create policy attendance_update_leadership
on public.attendance for update
to authenticated
using (private.is_leadership())
with check (private.is_leadership());

create policy attendance_delete_leadership
on public.attendance for delete
to authenticated
using (private.is_leadership());

create policy hub_records_select_authorized
on public.hub_records for select
to authenticated
using (
  private.is_leadership()
  or (
    collection <> 'credentials'
    and (
      owner_id is null
      or owner_id = ''
      or owner_id = private.current_profile_id()
    )
  )
);

create policy hub_records_insert_authorized
on public.hub_records for insert
to authenticated
with check (
  private.is_leadership()
  or owner_id = private.current_profile_id()
);

create policy hub_records_update_authorized
on public.hub_records for update
to authenticated
using (
  private.is_leadership()
  or owner_id = private.current_profile_id()
)
with check (
  private.is_leadership()
  or owner_id = private.current_profile_id()
);

create policy hub_records_delete_authorized
on public.hub_records for delete
to authenticated
using (
  private.is_leadership()
  or owner_id = private.current_profile_id()
);

create policy audit_logs_select_leadership
on public.audit_logs for select
to authenticated
using (private.is_leadership());

create policy audit_logs_insert_authenticated
on public.audit_logs for insert
to authenticated
with check (actor_id = private.current_profile_id());

revoke all on table public.profiles from anon;
revoke all on table public.tasks from anon;
revoke all on table public.task_comments from anon;
revoke all on table public.notifications from anon;
revoke all on table public.attendance from anon;
revoke all on table public.hub_records from anon;
revoke all on table public.audit_logs from anon;

grant select, insert, update, delete on table public.profiles to authenticated;
grant select, insert, update, delete on table public.tasks to authenticated;
grant select, insert, update, delete on table public.task_comments to authenticated;
grant select, insert, update, delete on table public.notifications to authenticated;
grant select, insert, update, delete on table public.attendance to authenticated;
grant select, insert, update, delete on table public.hub_records to authenticated;
grant select, insert on table public.audit_logs to authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'hub_records'
  ) then
    alter publication supabase_realtime add table public.hub_records;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'audit_logs'
  ) then
    alter publication supabase_realtime add table public.audit_logs;
  end if;
end
$$;
