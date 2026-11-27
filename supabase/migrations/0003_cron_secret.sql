-- Geheimnis für Zeitplan-Aufrufe der kinderagenda-Funktionen (nur service_role kann es lesen).
select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'kinderagenda_cron_secret', 'x-cron-secret for kinderagenda edge functions')
where not exists (select 1 from vault.secrets where name = 'kinderagenda_cron_secret');

create or replace function kinderagenda.cron_secret()
returns text language sql stable security definer set search_path = '' as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'kinderagenda_cron_secret' limit 1;
$$;
revoke all on function kinderagenda.cron_secret() from public, anon, authenticated;
grant execute on function kinderagenda.cron_secret() to service_role;
