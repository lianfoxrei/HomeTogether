-- migration 019: support multiple assignees per family task (keeping assigned_to synced to first assignee)

alter table family_tasks
    add column assignee_ids_json text null after assigned_to;

update family_tasks
set assignee_ids_json = concat('[', assigned_to, ']')
where assigned_to is not null
  and assignee_ids_json is null;
