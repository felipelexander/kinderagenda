-- MS Sports: public timetables, no credentials or external write access.
create schema daycamp_sync;
revoke all on schema daycamp_sync from public, anon, authenticated;
create table daycamp_sync.runs (
 request_id bigint primary key, source_id uuid not null references kinderagenda.sources(id),
 requested_at timestamptz not null default now(), finished_at timestamptz,
 parsed int, added int, refreshed int, conflicts text[], error text
);
alter table daycamp_sync.runs enable row level security;

create function daycamp_sync.parse(html text)
returns table(code text,name text,town text,canton text,venue text,d1 text,d2 text,url text)
language sql immutable set search_path = pg_catalog as $parser$
with rows as (
 select row_html from regexp_split_to_table(html, '<tr>') row_html
 where position('formular/' in row_html)>0 and length(row_html)<6000
), fields as (
 select array_agg(trim(regexp_replace(m[1],'\s+',' ','g')) order by n) cells,
 substring(row_html from 'href="(/en/allgemeines/formular/[0-9]+/[FP][0-9]{2}-[0-9]+[a-z]?/[a-zA-Z0-9.+%/_?&;=-]+)"') link
 from rows cross join lateral regexp_matches(row_html,'<td>([^<]*)</td>','g') with ordinality t(m,n)
 group by row_html
), parsed as (
 select cells,link,split_part(link,'/',6) code,
 regexp_match(cells[2],'^([^<>&]{2,75}) \(([A-Z]{2})\)$') place,
 regexp_match(cells[4],'^([0-9]{2}\.[0-9]{2}\.[0-9]{4}) - ([0-9]{2}\.[0-9]{2}\.[0-9]{4})$') dates
 from fields where link is not null and cells[3] !~ '[<>&]' and length(cells[3])<=160
)
select code,cells[1] as name,place[1] town,place[2] canton,cells[3] venue,dates[1] d1,dates[2] d2,
 'https://www.mssports.ch'||replace(link,'&amp;','&') as url
from parsed where dates is not null and place is not null
 and cells[1]=code||', '||case left(code,1) when 'P' then 'ALDI Sportcamp' else 'toplehrstellen.ch Football Camp' end
$parser$;

create function daycamp_sync.fetch() returns void language plpgsql
set search_path=pg_catalog as $fetch$
begin
 delete from daycamp_sync.runs where requested_at < now()-interval '90 days';
 insert into daycamp_sync.runs(request_id,source_id)
 select net.http_get(url:=s.url,timeout_milliseconds:=30000),s.id
 from kinderagenda.sources s where s.active
 and s.url in ('https://www.mssports.ch/en/polysport-camps/dates','https://www.mssports.ch/en/football-camps/dates')
 and not exists (select from daycamp_sync.runs r where r.source_id=s.id and r.requested_at>now()-interval '12 hours');
end
$fetch$;

create function daycamp_sync.consume() returns void language plpgsql
set search_path=pg_catalog as $consume$
declare
 job record; item record; old_event kinderagenda.events%rowtype;
 first_day date; last_day date; start_time timestamptz; end_time timestamptz;
 brand text; heading text; problems text[]; total int; inserted int; refreshed_count int;
begin
 for job in
   select r.request_id,r.source_id,s.url,s.active,h.status_code,h.content
   from daycamp_sync.runs r join kinderagenda.sources s on s.id=r.source_id
   left join net._http_response h on h.id=r.request_id
   where r.finished_at is null and (h.id is not null or r.requested_at<now()-interval '15 minutes')
   for update of r skip locked
 loop
  begin
   if not job.active or job.status_code is distinct from 200 or coalesce(length(job.content),0) not between 1000 and 1500000 then
     raise exception 'Source inactive, timeout or unexpected response (HTTP %)',job.status_code;
   end if;
   total:=0; inserted:=0; refreshed_count:=0; problems:='{}';
   for item in select * from daycamp_sync.parse(job.content) loop
    if left(item.code,1)<>(case when job.url like '%/polysport-camps/dates' then 'P' else 'F' end) then continue; end if;
    first_day:=to_date(item.d1,'DD.MM.YYYY');
    last_day:=to_date(item.d2,'DD.MM.YYYY');
    if to_char(first_day,'YY')<>substr(item.code,2,2) or last_day-first_day not between 0 and 6
       or first_day <= (now() at time zone 'Europe/Zurich')::date or first_day>current_date+550 then continue; end if;
    total:=total+1;
    if total>350 then raise exception 'Unexpected row count'; end if;
    start_time:=first_day::timestamp at time zone 'Europe/Zurich';
    end_time:=(last_day+time '23:59') at time zone 'Europe/Zurich';
    brand:=split_part(item.name,', ',2);
    heading:=brand||' '||item.town||' ('||item.canton||')';
    select * into old_event from kinderagenda.events e
    where e.dedupe_key='daycamp:ms:'||item.code
      or (e.source_url like 'https://www.mssports.ch/%' and split_part(e.source_url,'/',8)=item.code)
      or (e.starts_at=start_time and (lower(e.title)=lower(heading)
          or (e.source_id=job.source_id and lower(e.locality)=lower(item.town))))
    order by (e.dedupe_key='daycamp:ms:'||item.code) desc nulls last limit 1;
    if found then
      if old_event.status='review' and old_event.dedupe_key='daycamp:ms:'||item.code
        and old_event.title=heading and old_event.camp_kind='day' then
        update kinderagenda.events set starts_at=start_time,ends_at=end_time,
          venue_name=item.venue,source_url=item.url,registration_url=item.url,updated_at=now()
        where id=old_event.id and status='review'
          and (starts_at,ends_at,venue_name,source_url) is distinct from (start_time,end_time,item.venue,item.url);
        if found then refreshed_count:=refreshed_count+1; end if;
      elsif old_event.status<>'rejected' and (old_event.camp_kind is distinct from 'day' or
        old_event.starts_at<>start_time or old_event.ends_at is distinct from end_time
        or old_event.title<>heading or old_event.venue_name is distinct from item.venue) then
        problems:=array_append(problems,item.code);
      end if;
      continue;
    end if;
    insert into kinderagenda.events
      (slug,status,source_id,source_url,dedupe_key,title,lang,summary_de,summary_fr,
       starts_at,ends_at,all_day,venue_name,locality,canton,registration_url,organizer_name,
       review_reason,camp_kind,day_start,day_end)
    values ('ms-sports-'||lower(item.code),'review',job.source_id,item.url,'daycamp:ms:'||item.code,
      heading,'de',
      case left(item.code,1) when 'P' then 'Polysport-Tagescamp' else 'Fussball-Tagescamp' end||
       ' von MS Sports in '||item.town||'. Veranstaltungsort laut Anbieter: '||item.venue||'.',
      case left(item.code,1) when 'P' then 'Camp de jour multisports' else 'Camp de football sans nuitée' end||
       ' de MS Sports à '||item.town||'. Lieu indiqué par l’organisateur : '||item.venue||'.',
      start_time,end_time,true,item.venue,item.town,item.canton,item.url,'MS Sports',
      'MS Sports '||item.code||' – Datum, Standort, Tagesprogramm und Anmeldung prüfen.',
      'day',case when substr(item.code,2,2)='27' then time '09:30' end,
      case when substr(item.code,2,2)='27' then time '16:00' end)
    on conflict do nothing;
    if found then inserted:=inserted+1; end if;
   end loop;
   if total=0 then raise exception 'No matching future day camps'; end if;
   update daycamp_sync.runs set finished_at=now(),parsed=total,added=inserted,refreshed=refreshed_count,conflicts=problems where request_id=job.request_id;
  exception when others then
   update daycamp_sync.runs set finished_at=now(),error=left(sqlerrm,300) where request_id=job.request_id;
  end;
 end loop;
end
$consume$;
revoke all on all functions in schema daycamp_sync from public,anon,authenticated;
select cron.schedule('kinderagenda-daycamp-fetch','15 6 * * 3','select daycamp_sync.fetch()');
select cron.schedule('kinderagenda-daycamp-process','17,35 6 * * 3','select daycamp_sync.consume()');
