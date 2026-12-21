-- Run only after provider consent, worker deployment and creation of
-- daycamp_gateway_anon in Vault (public legacy anon JWT, never service_role).
do $$ begin
 if not exists(select 1 from vault.secrets where name='daycamp_gateway_anon') then
   raise exception 'Missing daycamp_gateway_anon';
 end if;
end $$;
create or replace function public.daycamp_tick() returns bigint
language sql security invoker set search_path='' as $$
 select net.http_post(
   url:='https://agabxkqmhuzkvorxopkw.supabase.co/functions/v1/daycamp-alerts',
   headers:=jsonb_build_object('Content-Type','application/json',
      'Authorization','Bearer '||(select decrypted_secret from vault.decrypted_secrets where name='daycamp_gateway_anon'),
      'x-daycamp-job',worker::text),
   body:='{}'::jsonb,timeout_milliseconds:=120000)
 from public.daycamp_alert_control where id;
$$;
revoke all on function public.daycamp_tick() from public,anon,authenticated,service_role;
select cron.schedule('daycamp-alerts','17,47 * * * *','select public.daycamp_tick()');
select public.daycamp_tick();
