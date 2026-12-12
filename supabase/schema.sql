-- 선타와 규돌프의 선물: 새 Supabase 프로젝트의 SQL Editor에 통째로 붙여넣고 Run 하면 된다.
-- 여러 번 실행해도 괜찮다.
--
-- 각자 명단에서 이름을 골라(없으면 등록해서) 말·스·신·타를 올릴 때마다 한 줄씩 쌓는다. 비밀번호는 없다.
-- 이름 고치기·구역 바꾸기·명단에서 빼기·잘못 올린 기록 지우기는 관리자만 한다.

-- 명단 ------------------------------------------------------------------

create table if not exists public.kids (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 20 and name = btrim(name)),
  gym int check (gym between 1 and 5), -- 구역
  created_at timestamptz not null default now()
);

-- 올린 기록 --------------------------------------------------------------

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  kid_id uuid not null references public.kids (id) on delete cascade,
  talks int not null default 0 check (talks between 0 and 999), -- 말걸기
  stops int not null default 0 check (stops between 0 and 999), -- 스탑
  sinchat int not null default 0 check (sinchat between 0 and 999), -- 신찾
  tachat int not null default 0 check (tachat between 0 and 999), -- 타찾
  created_at timestamptz not null default now(),
  check (talks + stops + sinchat + tachat > 0)
);

create index if not exists reports_kid_id_idx on public.reports (kid_id);
create index if not exists reports_created_at_idx on public.reports (created_at desc);

-- 어린이별 합계 (대시보드가 읽는다)
create or replace view public.kid_totals with (security_invoker = true) as
select
  k.id,
  k.name,
  k.gym,
  coalesce(sum(r.talks), 0)::int as talks,
  coalesce(sum(r.stops), 0)::int as stops,
  coalesce(sum(r.sinchat), 0)::int as sinchat,
  coalesce(sum(r.tachat), 0)::int as tachat
from public.kids k
left join public.reports r on r.kid_id = k.id
group by k.id;

-- 관리자 ------------------------------------------------------------------
-- Authentication > Users > Add user로 관리자 계정을 만든 뒤 이메일을 넣는다:
--   insert into public.admins (email) values ('관리자이메일@example.com');

create table if not exists public.admins (
  email text primary key
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from admins where email = auth.jwt() ->> 'email');
$$;

-- 권한 --------------------------------------------------------------------
-- 누구나 보고, 이름을 등록하고, 기록을 올린다. 고치고 지우는 건 관리자만.

alter table public.kids enable row level security;
alter table public.reports enable row level security;
alter table public.admins enable row level security;

drop policy if exists "누구나 명단을 본다" on public.kids;
create policy "누구나 명단을 본다" on public.kids for select using (true);
drop policy if exists "누구나 이름을 등록한다" on public.kids;
create policy "누구나 이름을 등록한다" on public.kids for insert with check (true);
drop policy if exists "관리자만 명단을 고친다" on public.kids;
create policy "관리자만 명단을 고친다" on public.kids for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists "관리자만 명단에서 뺀다" on public.kids;
create policy "관리자만 명단에서 뺀다" on public.kids for delete using (public.is_admin());

drop policy if exists "누구나 기록을 본다" on public.reports;
create policy "누구나 기록을 본다" on public.reports for select using (true);
drop policy if exists "누구나 기록을 올린다" on public.reports;
create policy "누구나 기록을 올린다" on public.reports for insert with check (true);
drop policy if exists "관리자만 기록을 지운다" on public.reports;
create policy "관리자만 기록을 지운다" on public.reports for delete using (public.is_admin());

revoke all on public.kids, public.reports, public.admins, public.kid_totals from anon, authenticated;
grant select, insert on public.kids, public.reports to anon, authenticated;
grant update, delete on public.kids to authenticated;
grant delete on public.reports to authenticated;
grant select on public.kid_totals to anon, authenticated;

notify pgrst, 'reload schema';
