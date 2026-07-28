-- Restrict privileged RPCs to signed-in users. Each RPC also performs its own
-- leadership check before touching Auth or profile data.
revoke all on function public.admin_create_valour_user(text, text, text, text, text) from public;
revoke all on function public.admin_create_valour_user(text, text, text, text, text) from anon;
grant execute on function public.admin_create_valour_user(text, text, text, text, text) to authenticated;

revoke all on function public.admin_reset_valour_password(text, text) from public;
revoke all on function public.admin_reset_valour_password(text, text) from anon;
grant execute on function public.admin_reset_valour_password(text, text) to authenticated;

revoke all on function public.admin_update_valour_user(text, text, text, text, text, text, text, text, text) from public;
revoke all on function public.admin_update_valour_user(text, text, text, text, text, text, text, text, text) from anon;
grant execute on function public.admin_update_valour_user(text, text, text, text, text, text, text, text, text) to authenticated;

-- These legacy helpers are no longer used after the private trigger migration.
drop function if exists public.notify_task_assigned();
drop function if exists public.notify_task_commented();

-- Keep the event-trigger helper private to Postgres while pinning its lookup path.
alter function public.rls_auto_enable() set search_path = pg_catalog, public;
revoke all on function public.rls_auto_enable() from public;
revoke all on function public.rls_auto_enable() from anon;
revoke all on function public.rls_auto_enable() from authenticated;
