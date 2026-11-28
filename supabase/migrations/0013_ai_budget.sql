-- KI-Kosten im Griff: Protokoll jedes Claude-Aufrufs, Monatsbudget, Fingerabdrücke geladener Seiten,
-- und die Prüfung der Ausflugsziele verteilt auf einen täglichen Lauf.

create table if not exists kinderagenda.ai_usage (
  id                uuid primary key,
  at                timestamptz not null default now(),
  fn                text not null,          -- Funktion: feriennet, extract, own, submit, attractions
  model             text not null,
  input_tokens      integer not null default 0,
  output_tokens     integer not null default 0,
  cache_read_tokens integer not null default 0,
  cost_usd          numeric(10,5) not null default 0
);
create index if not exists ai_usage_at on kinderagenda.ai_usage (at);

create table if not exists kinderagenda.ai_settings (
  key   text primary key,
  value numeric not null,
  note  text
);
insert into kinderagenda.ai_settings (key, value, note)
values ('monthly_budget_usd', 20, 'Monatsbudget für alle Claude-Aufrufe der Kinderagenda; bei Erreichen hören die Funktionen auf.')
on conflict (key) do nothing;

create table if not exists kinderagenda.page_seen (
  url     text primary key,
  hash    text not null,
  links   text[],                           -- bei Übersichtsseiten: letzte Link-Auswahl
  seen_at timestamptz not null default now()
);

-- nur service_role (Edge Functions); für anon/authenticated unsichtbar
alter table kinderagenda.ai_usage enable row level security;
alter table kinderagenda.ai_settings enable row level security;
alter table kinderagenda.page_seen enable row level security;
revoke all on kinderagenda.ai_usage, kinderagenda.ai_settings, kinderagenda.page_seen from anon, authenticated;
grant all on kinderagenda.ai_usage, kinderagenda.ai_settings, kinderagenda.page_seen to service_role;

-- Restbudget im laufenden Monat (Zeitzone Zürich)
create or replace function kinderagenda.ai_budget_left() returns numeric
language sql stable security definer set search_path = '' as $$
  select (select value from kinderagenda.ai_settings where key = 'monthly_budget_usd')
       - coalesce((select sum(cost_usd) from kinderagenda.ai_usage
                   where at >= date_trunc('month', now() at time zone 'Europe/Zurich') at time zone 'Europe/Zurich'), 0)
$$;
revoke all on function kinderagenda.ai_budget_left() from public, anon, authenticated;
grant execute on function kinderagenda.ai_budget_left() to service_role;

-- Ausflugsziele: täglich 6 prüfen (neue zuerst, dann jährliche Nachprüfung), 05:13 UTC
do $$
declare j record;
begin
  for j in select jobid from cron.job where jobname = 'kinderagenda-attractions' loop
    perform cron.unschedule(j.jobid);
  end loop;
  perform cron.schedule('kinderagenda-attractions', '13 5 * * *', $c$ select net.http_post(
    url := 'https://agabxkqmhuzkvorxopkw.supabase.co/functions/v1/kinderagenda-attractions',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'kinderagenda_cron_secret')),
    body := '{"limit": 6}'::jsonb); $c$);
end $$;
