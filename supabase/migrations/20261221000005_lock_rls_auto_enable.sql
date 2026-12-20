-- Phase 3, migration 5: public.rls_auto_enable() is Supabase's safety net (event trigger
-- "ensure_rls" turns on Row Level Security for every new table). Keep it, but nobody
-- outside the database should be able to call it directly through the API.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
