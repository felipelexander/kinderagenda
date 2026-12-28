create table public.daycamp_steps (
 day date not null, brand text not null, camp text not null, metric text not null,
 channel text not null, hits bigint not null,
 primary key(day,brand,camp,metric,channel)
);
alter table public.daycamp_steps enable row level security;
revoke all on public.daycamp_steps from public,anon,authenticated;
grant select on public.daycamp_steps to authenticated;
create policy daycamp_steps_admin on public.daycamp_steps for select to authenticated using ((select public.is_admin()));

create function public.daycamp_step(p_brand text,p_metric text,p_channel text,p_camp text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if p_brand in ('futurekids','frilingue') and p_channel in ('direct','internal','ai','social','search','referral')
 and p_metric in ('view','active','dates','source','handoff','recommend')
 and (p_camp='general' or (length(p_camp)<=120 and
   case when p_brand='futurekids' then p_camp ~ '^futurekids-[a-z0-9-]+$'
   else p_camp ~ '^(fri-night-|daycamp-(braunwald|liddes)-)[a-z0-9-]+$' end)) then
   insert into public.daycamp_steps as s values ((now() at time zone 'Europe/Zurich')::date,p_brand,p_camp,p_metric,p_channel,1)
   on conflict(day,brand,camp,metric,channel) do update set hits=s.hits+1;
 end if;
end; $$;
revoke all on function public.daycamp_step(text,text,text,text) from public;
grant execute on function public.daycamp_step(text,text,text,text) to anon,authenticated;
