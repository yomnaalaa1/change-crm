-- Package manager: delete a package only when nothing uses it.
-- Returns true when deleted, false when memberships or leads still point to it
-- (the app then offers "Hide from sale" instead). Runs with the caller's rights (RLS applies).
create function public.delete_package_if_unused(p_id uuid)
returns boolean
language plpgsql
set search_path = ''
as $$
begin
  if exists (select 1 from public.memberships where package_id = p_id)
     or exists (select 1 from public.leads where suggested_package_id = p_id) then
    return false;
  end if;
  delete from public.packages where id = p_id;
  return found;
end;
$$;

revoke all on function public.delete_package_if_unused(uuid) from public, anon;
grant execute on function public.delete_package_if_unused(uuid) to authenticated;
