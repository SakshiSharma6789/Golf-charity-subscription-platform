-- Ensure subscribers only see/modify official published draws,
-- not admin simulation rows.

drop policy if exists "draw_results_select_own" on public.draw_results;
create policy "draw_results_select_own"
on public.draw_results
for select
using (
  auth.uid() = user_id
  and exists (
    select 1
    from public.draws d
    where d.id = public.draw_results.draw_id
      and d.is_simulation = false
      and d.published_at is not null
  )
);

drop policy if exists "draw_results_update_own" on public.draw_results;
create policy "draw_results_update_own"
on public.draw_results
for update
using (
  auth.uid() = user_id
  and exists (
    select 1
    from public.draws d
    where d.id = public.draw_results.draw_id
      and d.is_simulation = false
      and d.published_at is not null
  )
);

