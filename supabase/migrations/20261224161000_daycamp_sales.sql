-- No browser identifiers or raw URLs. Provider totals are authoritative daily snapshots.
create table public.daycamp_sales_daily (
  day date not null, brand text not null check(brand in ('futurekids','frilingue','site')),
  metric text not null check(metric in ('entry','view','handoff','recommend','advisor','started','confirmed','net_chf')),
  channel text not null check(channel in ('direct','search','ai','social','referral','internal','provider')),
  value numeric(16,2) not null default 0,
  primary key(day,brand,metric,channel),
  check ((metric in ('started','confirmed','net_chf')) = (channel='provider')),
  check (metric='net_chf' or (value>=0 and value=trunc(value)))
);
alter table public.daycamp_sales_daily enable row level security;
revoke all on public.daycamp_sales_daily from public,anon,authenticated;
grant select on public.daycamp_sales_daily to authenticated;
grant select,insert,update on public.daycamp_sales_daily to service_role;
create policy daycamp_sales_admin on public.daycamp_sales_daily for select to authenticated using ((select public.is_admin()));
create function public.daycamp_count(p_brand text,p_metric text,p_channel text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if p_metric is null or p_metric not in ('entry','view','handoff','recommend','advisor')
    or p_channel is null or p_channel not in ('direct','search','ai','social','referral','internal')
    or p_brand is null or p_brand not in ('site','frilingue','futurekids')
    or (p_metric in ('entry','advisor'))<>(p_brand='site') then return; end if;
 insert into public.daycamp_sales_daily as d(day,brand,metric,channel,value)
 values ((now() at time zone 'Europe/Zurich')::date,p_brand,p_metric,p_channel,1)
 on conflict (day,brand,metric,channel) do update set value=d.value+1;
end; $$;
revoke all on function public.daycamp_count(text,text,text) from public;
grant execute on function public.daycamp_count(text,text,text) to anon,authenticated;
