-- Filter auf der Website: Kanton und Ort pro Event, mehr Kategorien.
alter table kinderagenda.events add column if not exists zip text;
alter table kinderagenda.events add column if not exists locality text;          -- Ortsname wie in der Quelle, z. B. 'Weinfelden'
alter table kinderagenda.events add column if not exists canton text check (canton is null or canton ~ '^[A-Z]{2}$');
create index if not exists events_canton on kinderagenda.events (canton);

update kinderagenda.categories set name_de = 'Basteln & Gestalten', name_fr = 'Bricolage & création', name_it = 'Bricolage e creatività', name_en = 'Arts & crafts' where key = 'workshop';
insert into kinderagenda.categories (key, name_de, name_fr, name_it, name_en) values
  ('natur',   'Natur & Tiere',     'Nature & animaux',     'Natura e animali',   'Nature & animals'),
  ('technik', 'Technik & Wissen',  'Technique & sciences', 'Tecnica e scienza',  'Science & tech'),
  ('kochen',  'Kochen & Backen',   'Cuisine & pâtisserie', 'Cucina e dolci',     'Cooking & baking'),
  ('musik',   'Musik & Tanz',      'Musique & danse',      'Musica e danza',     'Music & dance'),
  ('ausflug', 'Ausflug & Besuch',  'Sortie & visite',      'Gita e visita',      'Outing & visit')
on conflict (key) do nothing;
