-- Veranstalter-Mails über Resend (1.1.2027, Philipp): nicht mehr als Gmail-Entwürfe, sondern von familymap.ch.
-- Eine Zeile pro angeschriebenem Ausflugsziel. Versandt wird nur, was freigegeben ist (status = 'approved'),
-- höchstens 20 pro Tag, von der Funktion kinderagenda-outreach. Der Kontakt steht weiter in Studio → People.
create table if not exists kinderagenda.outreach (
  id uuid primary key default gen_random_uuid(),
  attraction_slug text not null unique,
  contact_id uuid references public.social_studio_contacts(id) on delete set null,
  email text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  email_source text not null,               -- Seite des Anbieters, auf der die Adresse steht
  lang text not null default 'de' check (lang in ('de','fr','it','en')),
  status text not null default 'draft' check (status in ('draft','approved','sent','failed','skipped')),
  note text,
  approved_at timestamptz,
  sent_at timestamptz,
  resend_id text,
  error text,
  created_at timestamptz not null default now()
);
create index if not exists outreach_status_idx on kinderagenda.outreach (status);

-- Nur Service-Rolle (Funktion) und Hub-Admins.
alter table kinderagenda.outreach enable row level security;
drop policy if exists outreach_admin on kinderagenda.outreach;
create policy outreach_admin on kinderagenda.outreach for all to authenticated
  using (public.is_admin_user(auth.uid())) with check (public.is_admin_user(auth.uid()));
