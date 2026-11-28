-- Eingereichte Angebote von Veranstaltern. Nur service_role (Edge Function) liest und schreibt.
create table if not exists kinderagenda.submissions (
  id              uuid primary key default gen_random_uuid(),
  event_id        uuid references kinderagenda.events(id) on delete set null,
  contact_name    text,
  contact_email   text not null,
  ip_hash         text,                -- gehashte IP für Rate-Limit, keine Klar-IP
  decision_token  text not null unique, -- für Freigabe/Ablehnung per Link
  ai_verdict      jsonb,               -- Einschätzung von Claude
  decided_at      timestamptz,
  decision        text check (decision in ('approved', 'rejected')),
  created_at      timestamptz not null default now()
);
alter table kinderagenda.submissions enable row level security;
-- keine Policy: für anon/authenticated unsichtbar
revoke all on kinderagenda.submissions from anon, authenticated;
grant all on kinderagenda.submissions to service_role;
create index if not exists submissions_ip_created on kinderagenda.submissions (ip_hash, created_at);

insert into kinderagenda.sources (name, kind, url, active, trusted, public_label, notes)
select 'Eingereicht von Veranstaltern', 'manual', 'https://kinderagenda.ch/eintragen', true, false, 'Eingetragen vom Veranstalter', 'Formular auf der Website; jede Einreichung wird von Philipp per E-Mail-Link freigegeben.'
where not exists (select 1 from kinderagenda.sources where kind = 'manual' and name = 'Eingereicht von Veranstaltern');

alter table kinderagenda.submissions add column if not exists lang text check (lang in ('de','fr','it','en'));
