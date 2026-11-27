-- Sichtbare Quellenangabe pro Event (sources ist für Besucher nicht lesbar).
alter table kinderagenda.sources add column if not exists public_label text;
alter table kinderagenda.events add column if not exists source_label text;

update kinderagenda.sources set public_label = 'Pro Juventute Feriennet' where name like 'Feriennet %';
update kinderagenda.sources set public_label = 'Fonte: Agenda dell’Osservatorio culturale del Cantone Ticino, www.ti.ch/oc' where name like 'Agenda culturale%';
update kinderagenda.sources set public_label = 'Landesmuseum Zürich' where name like 'Landesmuseum%';
update kinderagenda.sources set public_label = 'Kunstmuseum Bern' where name like 'Kunstmuseum Bern%';

create or replace function kinderagenda.set_source_label() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.source_id is not null then
    select s.public_label into new.source_label from kinderagenda.sources s where s.id = new.source_id;
  end if;
  return new;
end $$;
drop trigger if exists events_source_label on kinderagenda.events;
create trigger events_source_label before insert or update of source_id on kinderagenda.events
  for each row execute function kinderagenda.set_source_label();

update kinderagenda.events e set source_label = s.public_label from kinderagenda.sources s where s.id = e.source_id;
