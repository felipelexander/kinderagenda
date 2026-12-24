-- One row per brand/day. Import daycamp.ch-attributed counts only.
create function public.daycamp_import_totals(p_rows jsonb)
returns integer language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 if not coalesce(public.is_admin(),false) then raise exception 'Admin required'; end if;
 if jsonb_array_length(p_rows) not between 1 and 730 then raise exception 'Invalid length'; end if;
 if exists (
   select 1 from jsonb_to_recordset(p_rows) r(day date,brand text,started numeric,confirmed numeric,net_chf numeric)
   where r.brand is null or r.brand not in ('frilingue','futurekids') or r.day is null
   or r.day > (now() at time zone 'Europe/Zurich')::date or r.day < date '2026-01-01'
   or coalesce(r.started,r.confirmed,r.net_chf) is null
   or r.started not between 0 and 10000000 or r.confirmed not between 0 and 10000000
   or r.net_chf not between -1000000000 and 1000000000
 ) then raise exception 'Invalid daily totals'; end if;
 insert into public.daycamp_sales_daily(day,brand,metric,channel,value)
 select r.day,r.brand,v.metric,'provider',v.value
 from jsonb_to_recordset(p_rows) r(day date,brand text,started numeric,confirmed numeric,net_chf numeric)
 cross join lateral (values ('started',r.started),('confirmed',r.confirmed),('net_chf',r.net_chf)) v(metric,value)
 where v.value is not null
 on conflict (day,brand,metric,channel) do update set value=excluded.value;
 get diagnostics n=row_count;
 return n;
end; $$;
revoke all on function public.daycamp_import_totals(jsonb) from public,anon;
grant execute on function public.daycamp_import_totals(jsonb) to authenticated;
