-- More about you (optional), rough distance (optional), and what to email people about.

insert into private.choices (kind, name) values
  ('interests', 'Cooking'), ('interests', 'Music'), ('interests', 'Movies and shows'), ('interests', 'Fitness'),
  ('interests', 'Cricket'), ('interests', 'Football'), ('interests', 'Badminton'), ('interests', 'Running'),
  ('interests', 'Trekking'), ('interests', 'Travel'), ('interests', 'Gaming'), ('interests', 'Reading'),
  ('interests', 'Art and design'), ('interests', 'Photography'), ('interests', 'Dance'), ('interests', 'Startups'),
  ('interests', 'Volunteering'), ('interests', 'Animals'), ('interests', 'Eating out'), ('interests', 'Board games');

alter table public.profiles drop constraint profiles_bio_check;
alter table public.profiles
  add constraint profiles_bio_check check (char_length(bio) <= 500),
  add interests text[] not null default '{}',
  add hometown text not null default '' check (char_length(hometown) <= 40),
  -- Where the person was when they chose to share it, moved to the nearest point of a 2 km grid.
  add near_lat numeric check (near_lat between -90 and 90),
  add near_lng numeric check (near_lng between -180 and 180),
  add constraint profiles_near_check check ((near_lat is null) = (near_lng is null)),
  add email_alerts boolean not null default true,
  add visible_at timestamptz not null default now(), -- when others could first see this profile
  add fits_alert_at timestamptz not null default now(); -- when we last emailed about new people
grant insert (interests, hometown), update (interests, hometown, near_lat, near_lng, email_alerts)
  on public.profiles to authenticated;

create or replace function private.check_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' and (new.birth_date > current_date - interval '18 years' or new.birth_date < '1920-01-01') then
    raise exception 'You need to be 18 or older to use Roomie.';
  end if;
  if not private.valid_home(new.home) then
    raise exception 'Some answers are missing or not valid.';
  end if;
  if tg_op = 'INSERT' or new.photos is distinct from old.photos then
    if cardinality(new.photos) not between 2 and 6 then
      raise exception 'Add between 2 and 6 photos of yourself.';
    end if;
    if (select count(distinct o.name) from storage.objects o
        where o.bucket_id = 'photos' and o.name = any (new.photos) and o.name like new.id::text || '/%')
      <> cardinality(new.photos) then
      raise exception 'A photo didn’t upload. Please try again.';
    end if;
    new.photos_checked_at := null;
    if tg_op = 'UPDATE' then
      delete from public.photo_checks where person = new.id;
      if cardinality(old.photos) < 2 then new.visible_at := now(); end if;
    end if;
  end if;
  if cardinality(new.interests) > 8 or exists (
    select 1 from unnest(new.interests) i
    where not exists (select 1 from private.choices c where c.kind = 'interests' and c.name = i)) then
    raise exception 'Choose up to 8 interests from the list.';
  end if;
  -- Rounded here too, so an exact place is never stored even if the app sends one.
  new.near_lat := round(new.near_lat / 0.02) * 0.02;
  new.near_lng := round(new.near_lng / 0.02) * 0.02;
  new.name := btrim(new.name);
  new.occupation := btrim(new.occupation);
  new.hometown := btrim(new.hometown);
  return new;
end $$;

-- Whole kilometres between two rounded places, or nothing unless both people share theirs.
create function private.distance_km(a public.profiles, b public.profiles) returns int
language sql immutable set search_path = '' as $$
  select case when a.near_lat is not null and b.near_lat is not null then round(12742 * asin(least(1, sqrt(
    power(sin(radians((b.near_lat - a.near_lat)::float8) / 2), 2)
    + cos(radians(a.near_lat::float8)) * cos(radians(b.near_lat::float8))
      * power(sin(radians((b.near_lng - a.near_lng)::float8) / 2), 2)))))::int end
$$;
revoke execute on function private.distance_km(public.profiles, public.profiles) from public, anon, authenticated;

create or replace function private.card(me public.profiles, them public.profiles) returns jsonb
language sql stable set search_path = '' as $$
  select private.compare(me.home, them.home) || jsonb_build_object(
    'id', them.id,
    'name', them.name,
    'age', extract(year from age(them.birth_date))::int,
    'occupation', them.occupation,
    'bio', them.bio,
    'interests', to_jsonb(them.interests),
    'hometown', them.hometown,
    'distance', private.distance_km(me, them),
    'photos', to_jsonb(them.photos),
    'photosChecked', them.photos_checked_at is not null,
    'areas', private.shared_areas(me.home, them.home),
    'languages', (select coalesce(jsonb_agg(l.value order by l.ordinality), '[]')
      from jsonb_array_elements(coalesce(me.home -> 'picks' -> 'languages', '[]')) with ordinality l
      where them.home -> 'picks' -> 'languages' @> l.value),
    'answers', (select coalesce(jsonb_object_agg(e.key, e.value), '{}') from jsonb_each(them.home -> 'answers') e
      where e.key in ('situation', 'moveIn', 'stay', 'rentMin', 'rentMax', 'bedtime', 'wakeTime',
                      'roomTidiness', 'cooking', 'parties', 'workMode', 'workHours', 'interaction', 'pets')))
$$;

-- ---------------------------------------------------------------- email alerts
-- Things that happened and still need an email. supabase/functions/alerts sends them.
create table private.outbox (
  id bigint generated always as identity primary key,
  person uuid not null references auth.users on delete cascade,
  kind text not null, -- match, checked, declined, selfie or report
  name text not null default '',
  created_at timestamptz not null default now()
);
create table private.alert_days (day date primary key, sent int not null default 0);
-- The sender has to know this key, so nobody else can start it.
create table private.alert_key (key text primary key default encode(extensions.gen_random_bytes(32), 'hex'));
insert into private.alert_key default values;

alter table public.matches
  add alerted_a timestamptz, -- when each person was last emailed about messages here
  add alerted_b timestamptz;

create function private.queue_alert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare other uuid;
begin
  if tg_table_name = 'matches' then
    -- The person who just liked sees the match on screen. The other one gets an email.
    other := case when new.user_a = auth.uid() then new.user_b else new.user_a end;
    insert into private.outbox (person, kind, name)
      select other, 'match', p.name from public.profiles p
      where p.id = case when other = new.user_a then new.user_b else new.user_a end;
  elsif tg_table_name = 'reports' then
    insert into private.outbox (person, kind) select id, 'report' from private.admins;
  elsif tg_table_name = 'photo_checks' then
    if new.status = 'waiting' and old.status <> 'waiting' then
      insert into private.outbox (person, kind) select id, 'selfie' from private.admins;
    elsif new.status = 'declined' and old.status = 'waiting' then
      insert into private.outbox (person, kind) values (new.person, 'declined');
    end if;
  elsif new.photos_checked_at is not null and old.photos_checked_at is null then
    insert into private.outbox (person, kind) values (new.id, 'checked');
  end if;
  return null;
end $$;
revoke execute on function private.queue_alert() from public, anon, authenticated;
create trigger queue_alert after insert on public.matches for each row execute function private.queue_alert();
create trigger queue_alert after insert on public.reports for each row execute function private.queue_alert();
create trigger queue_alert after update on public.photo_checks for each row execute function private.queue_alert();
create trigger queue_alert after update of photos_checked_at on public.profiles
  for each row execute function private.queue_alert();

-- Hands over the next emails to send, and marks them as done. Nobody using the app can call this.
create function public.take_alerts(key text) returns setof jsonb
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  today date := (now() at time zone 'Asia/Kolkata')::date;
  room int;
  total int := 0;
  item record;
  fits int;
begin
  if not exists (select 1 from private.alert_key k where k.key = take_alerts.key) then
    raise exception 'Wrong key';
  end if;
  insert into private.alert_days (day) values (today) on conflict do nothing;
  -- A free Gmail account can send about 500 a day. Login codes need some of those.
  select least(20, 300 - sent) into room from private.alert_days where day = today for update;

  delete from private.outbox where created_at < now() - interval '1 day';
  for item in
    select o.id, o.kind, o.name, u.email, coalesce(p.email_alerts and not p.is_suspended, false) as wanted
    from private.outbox o join auth.users u on u.id = o.person left join public.profiles p on p.id = o.person
    order by o.id limit greatest(room, 0)
  loop
    delete from private.outbox where id = item.id;
    if item.wanted or item.kind in ('selfie', 'report') then
      total := total + 1;
      return next jsonb_build_object('email', item.email, 'kind', item.kind, 'name', item.name);
    end if;
  end loop;

  -- Messages left unread for 5 minutes. One email per chat until the person opens it.
  for item in
    select m.id, side.is_a, u.email, other.name
    from public.matches m
    cross join lateral (values (true, m.user_a, m.user_b, m.read_a, m.alerted_a),
                               (false, m.user_b, m.user_a, m.read_b, m.alerted_b)) side (is_a, person, other, read, alerted)
    join public.profiles p on p.id = side.person and p.email_alerts and not p.is_suspended
    join public.profiles other on other.id = side.other and not other.is_suspended
    join auth.users u on u.id = p.id
    where m.ended_at is null and (side.alerted is null or side.alerted < side.read)
      and exists (select 1 from public.messages g where g.match_id = m.id and g.sender = side.other
        and g.created_at > side.read and g.created_at < now() - interval '5 minutes')
    limit greatest(room - total, 0)
  loop
    update public.matches set
      alerted_a = case when item.is_a then now() else alerted_a end,
      alerted_b = case when item.is_a then alerted_b else now() end
      where id = item.id;
    total := total + 1;
    return next jsonb_build_object('email', item.email, 'kind', 'message', 'name', item.name);
  end loop;

  -- New people who fit: at most one email a day, in the daytime.
  if extract(hour from now() at time zone 'Asia/Kolkata') between 9 and 20 then
    for item in
      select p.id, u.email, p as profile from public.profiles p join auth.users u on u.id = p.id
      where p.email_alerts and p.is_active and not p.is_suspended and cardinality(p.photos) >= 2
        and p.fits_alert_at < now() - interval '1 day'
        and exists (select 1 from public.profiles n where n.visible_at > p.fits_alert_at and n.id <> p.id)
      order by p.fits_alert_at limit greatest(room - total, 0)
    loop
      select count(*) into fits from public.profiles n
        where n.visible_at > (item.profile).fits_alert_at and private.can_meet(item.profile, n)
          and private.compare((item.profile).home, n.home) ->> 'kind' = 'scored'
          and not exists (select 1 from public.swipes s where s.actor = item.id and s.target = n.id);
      update public.profiles set fits_alert_at = now() where id = item.id;
      if fits > 0 then
        total := total + 1;
        return next jsonb_build_object('email', item.email, 'kind', 'fits', 'count', fits);
      end if;
    end loop;
  end if;
  update private.alert_days set sent = sent + total where day = today;
end $$;
revoke execute on function public.take_alerts(text) from public, anon, authenticated;
grant execute on function public.take_alerts(text) to service_role;
