-- Klassenlager-Regionen: nur Ziele in diesen Kantonen zählen (Entscheid Philipp, 10.12.2026).
-- Die Luftlinie allein holte Ziele hinter den Berner Alpen ins Obersimmental (Pfyn-Finges, Saint-Léonard).
alter table kinderagenda.camp_regions add column if not exists cantons text[];
update kinderagenda.camp_regions set cantons = case key
  when 'glarnerland' then array['GL','SG']
  when 'grand-st-bernard' then array['VS']
  when 'obersimmental' then array['BE','FR']
  when 'nendaz' then array['VS'] end
where cantons is null;
