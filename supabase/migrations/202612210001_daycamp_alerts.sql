-- Private state. Only the daycamp edge worker may read or change it.
create table public.daycamp_alerts (
 id uuid primary key default gen_random_uuid(),
 email text not null check(length(email)<=254),
 lang text not null check(lang in ('de','fr','it','en')),
 filters jsonb not null,
 seen jsonb not null default '[]',
 active boolean not null default false,
 token uuid not null unique default gen_random_uuid(),
 created_at timestamptz not null default now(),
 confirmed_at timestamptz,
 checked_at timestamptz,
 expires_at timestamptz not null default now()+interval '24 hours',
 unique(email,active)
);
create table public.daycamp_alert_control (
 id boolean primary key default true check(id),
 worker uuid not null default gen_random_uuid(),
 checked_at timestamptz, status text, running_until timestamptz
);
insert into public.daycamp_alert_control default values;
create table public.daycamp_alert_limits (
 bucket text primary key, used int not null default 1,
 expires_at timestamptz not null
);
alter table public.daycamp_alerts enable row level security;
alter table public.daycamp_alert_control enable row level security;
alter table public.daycamp_alert_limits enable row level security;
revoke all on public.daycamp_alerts,public.daycamp_alert_control,public.daycamp_alert_limits from public,anon,authenticated;
grant select,insert,update,delete on public.daycamp_alerts,public.daycamp_alert_control,public.daycamp_alert_limits to service_role;
create function public.daycamp_reserve(p_bucket text,p_cap int,p_seconds int)
returns boolean language plpgsql set search_path='' as $$
begin
 insert into public.daycamp_alert_limits as l(bucket,expires_at)
 values (p_bucket,now()+make_interval(secs=>p_seconds))
 on conflict(bucket) do update set
 used=case when l.expires_at<=now() then 1 else l.used+1 end,
 expires_at=case when l.expires_at<=now() then excluded.expires_at else l.expires_at end
 where l.used<p_cap or l.expires_at<=now();
 return found;
end $$;
create function public.daycamp_confirm(p_token uuid)
returns boolean language plpgsql set search_path='' as $$
declare target public.daycamp_alerts%rowtype;
begin
 select * into target from public.daycamp_alerts where token=p_token and not active and expires_at>now() for update;
 if not found then return false; end if;
 delete from public.daycamp_alerts where email=target.email and active;
 update public.daycamp_alerts set active=true,confirmed_at=now(),token=gen_random_uuid(),expires_at=now()+interval '180 days' where id=target.id;
 return true;
end $$;
revoke all on function public.daycamp_reserve(text,int,int),public.daycamp_confirm(uuid) from public,anon,authenticated;
grant execute on function public.daycamp_reserve(text,int,int),public.daycamp_confirm(uuid) to service_role;
