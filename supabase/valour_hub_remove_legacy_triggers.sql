-- Remove legacy triggers that duplicated task notifications and timestamp work.
drop trigger if exists trg_notify_task_assigned on public.tasks;
drop trigger if exists trg_notify_task_commented on public.task_comments;
drop trigger if exists trg_tasks_updated_at on public.tasks;
drop trigger if exists trg_profiles_updated_at on public.profiles;
