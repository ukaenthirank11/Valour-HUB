-- Valour HUB task notifications are created inside Postgres so task changes
-- and their matching alerts are committed together.

drop trigger if exists trg_notify_task_assigned on public.tasks;
drop trigger if exists trg_notify_task_commented on public.task_comments;
drop trigger if exists trg_tasks_updated_at on public.tasks;
drop trigger if exists trg_profiles_updated_at on public.profiles;

create or replace function private.notify_task_change()
returns trigger
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
declare
  v_actor_id text;
begin
  v_actor_id := coalesce(private.current_profile_id(), new.assigned_by_id, '');

  if tg_op = 'INSERT' and coalesce(new.assignee_id, '') <> '' then
    insert into public.notifications (
      recipient_id,
      actor_id,
      type,
      title,
      message,
      entity_type,
      entity_id,
      action,
      priority
    )
    values (
      new.assignee_id,
      coalesce(new.assigned_by_id, v_actor_id),
      'task',
      'New task assigned',
      new.title,
      'task',
      new.id::text,
      'assigned',
      new.priority
    );
  elsif tg_op = 'UPDATE' then
    if new.assignee_id is distinct from old.assignee_id
       and coalesce(new.assignee_id, '') <> '' then
      insert into public.notifications (
        recipient_id,
        actor_id,
        type,
        title,
        message,
        entity_type,
        entity_id,
        action,
        priority
      )
      values (
        new.assignee_id,
        v_actor_id,
        'task',
        'Task reassigned',
        new.title,
        'task',
        new.id::text,
        'reassigned',
        new.priority
      );
    end if;

    if new.status is distinct from old.status
       and coalesce(new.assignee_id, '') <> '' then
      insert into public.notifications (
        recipient_id,
        actor_id,
        type,
        title,
        message,
        entity_type,
        entity_id,
        action,
        priority
      )
      values (
        new.assignee_id,
        v_actor_id,
        'task',
        'Task moved to ' || new.status,
        new.title,
        'task',
        new.id::text,
        'status-update',
        new.priority
      );
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists tasks_create_notification on public.tasks;
create trigger tasks_create_notification
after insert or update of assignee_id, status
on public.tasks
for each row
execute function private.notify_task_change();

create or replace function private.notify_task_comment()
returns trigger
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
declare
  v_task public.tasks%rowtype;
begin
  select *
  into v_task
  from public.tasks
  where id = new.task_id;

  if coalesce(v_task.assignee_id, '') <> ''
     and v_task.assignee_id is distinct from new.author_id then
    insert into public.notifications (
      recipient_id,
      actor_id,
      type,
      title,
      message,
      entity_type,
      entity_id,
      action,
      priority
    )
    values (
      v_task.assignee_id,
      coalesce(new.author_id, private.current_profile_id(), ''),
      'task',
      'New task comment',
      new.message,
      'task',
      v_task.id::text,
      'comment',
      v_task.priority
    );
  end if;

  return new;
end;
$$;

drop trigger if exists task_comments_create_notification on public.task_comments;
create trigger task_comments_create_notification
after insert
on public.task_comments
for each row
execute function private.notify_task_comment();
