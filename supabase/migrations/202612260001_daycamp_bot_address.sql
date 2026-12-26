-- daycamp.ch hat eine eigene Adresse (Philipp, 26.12.2026): der Bot nennt hello@daycamp.ch statt info@frilingue.ch.
-- Ändert nur diesen Text in kinderagenda.refresh_daycamp_bot_knowledge() (202612210002) und im gespeicherten Wissen.
-- In der Datenbank schon ausgeführt.
do $x$
begin
  execute replace(pg_get_functiondef('kinderagenda.refresh_daycamp_bot_knowledge()'::regprocedure), 'info@frilingue.ch', 'hello@daycamp.ch');
  update public.chatbot_knowledge set content = replace(content, 'info@frilingue.ch', 'hello@daycamp.ch'), updated_at = now()
  where config_id = 'c0a1b001-0000-4000-8000-00000000000a' and content like '%info@frilingue.ch%';
end $x$;
