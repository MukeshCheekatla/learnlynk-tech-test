-- LearnLynk Tech Test - Task 2: RLS Policies on leads

alter table public.leads enable row level security;

-- SELECT policy:
-- - Admins see all leads in their tenant
-- - Counselors see leads they own OR leads owned by users in their teams
create policy "leads_select_policy"
on public.leads
for select
using (
  tenant_id = (current_setting('request.jwt.claims', true)::jsonb ->> 'tenant_id')::uuid
  and (
    (current_setting('request.jwt.claims', true)::jsonb ->> 'role') = 'admin'
    or (
      (current_setting('request.jwt.claims', true)::jsonb ->> 'role') = 'counselor'
      and (
        owner_id = (current_setting('request.jwt.claims', true)::jsonb ->> 'user_id')::uuid
        or exists (
          select 1 from public.user_teams ut1
          join public.user_teams ut2 on ut1.team_id = ut2.team_id
          where ut1.user_id = (current_setting('request.jwt.claims', true)::jsonb ->> 'user_id')::uuid
          and ut2.user_id = leads.owner_id
        )
      )
    )
  )
);

-- INSERT policy: counselors/admins can insert leads for their tenant
create policy "leads_insert_policy"
on public.leads
for insert
with check (
  tenant_id = (current_setting('request.jwt.claims', true)::jsonb ->> 'tenant_id')::uuid
  and (current_setting('request.jwt.claims', true)::jsonb ->> 'role') in ('admin', 'counselor')
);
