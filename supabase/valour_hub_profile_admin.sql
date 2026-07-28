alter table public.profiles
  add column if not exists dob date;

create or replace function public.admin_update_valour_user(
  p_user_id text,
  p_username text,
  p_full_name text,
  p_role text,
  p_contact_email text default '',
  p_phone text default '',
  p_dob text default '',
  p_photo text default '',
  p_new_password text default ''
)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_auth_id uuid;
  login_email text;
  updated_profile public.profiles;
begin
  if not private.is_leadership() then
    raise exception 'Administrator access is required';
  end if;
  if p_role not in ('admin', 'manager', 'founder', 'cofounder', 'md', 'employee') then
    raise exception 'Invalid role';
  end if;
  if coalesce(length(trim(p_username)), 0) < 3 then
    raise exception 'Username is too short';
  end if;
  if p_new_password <> '' and length(p_new_password) < 4 then
    raise exception 'Password must contain at least 4 characters';
  end if;

  select auth_user_id into target_auth_id
  from public.profiles
  where user_id = p_user_id
  limit 1;

  if target_auth_id is null then
    raise exception 'User not found';
  end if;

  if exists (
    select 1
    from public.profiles
    where lower(username) = lower(trim(p_username))
      and user_id <> p_user_id
  ) then
    raise exception 'Username already exists';
  end if;

  login_email :=
    lower(regexp_replace(trim(p_username), '[^a-zA-Z0-9._-]+', '-', 'g'))
    || '@login.valourhub.app';

  update auth.users
  set email = login_email,
      encrypted_password = case
        when p_new_password <> '' then extensions.crypt(p_new_password, extensions.gen_salt('bf'))
        else encrypted_password
      end,
      raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb)
        || jsonb_build_object('username', trim(p_username), 'full_name', trim(p_full_name)),
      updated_at = now()
  where id = target_auth_id;

  update auth.identities
  set identity_data = coalesce(identity_data, '{}'::jsonb)
        || jsonb_build_object('email', login_email),
      updated_at = now()
  where user_id = target_auth_id
    and provider = 'email';

  update public.profiles
  set username = trim(p_username),
      full_name = trim(p_full_name),
      role = p_role,
      email = coalesce(p_contact_email, ''),
      phone = coalesce(p_phone, ''),
      dob = nullif(p_dob, '')::date,
      photo = coalesce(p_photo, ''),
      updated_at = now()
  where user_id = p_user_id
  returning * into updated_profile;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, payload)
  values (
    private.current_profile_id(),
    'update',
    'profile',
    p_user_id,
    jsonb_build_object('username', trim(p_username), 'role', p_role)
  );

  return updated_profile;
end
$$;

revoke all on function public.admin_update_valour_user(text, text, text, text, text, text, text, text, text) from public;
grant execute on function public.admin_update_valour_user(text, text, text, text, text, text, text, text, text) to authenticated;
