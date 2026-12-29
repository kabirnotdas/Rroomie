-- Roomie's database: profiles, likes, matches, chat and safety tools.
--
-- People can only read their own row in each table. Everything they see about
-- someone else comes from the functions below, which hand out a chosen few
-- details and never the full answers.

create schema if not exists private; -- not reachable from the app
revoke all on schema private from public, anon, authenticated;

-- ---------------------------------------------------------------- questions
-- A copy of src/matching/questionnaire.ts. tests/backend checks they agree.
create table private.questions (
  id text primary key,
  options int not null,
  required boolean not null,
  against text
);
create table private.choices (kind text, name text, primary key (kind, name));

insert into private.questions (id, options, required, against) values
  ('situation', 3, true, null),
  ('moveIn', 4, true, null),
  ('stay', 3, false, null),
  ('rentMin', 9, true, null),
  ('rentMax', 9, true, null),
  ('bills', 3, true, null),
  ('bedtime', 5, true, null),
  ('wakeTime', 5, true, null),
  ('roomType', 3, false, null),
  ('roomTidiness', 3, true, null),
  ('privacy', 3, true, null),
  ('kitchenFood', 3, true, 'kitchenFood'),
  ('cooking', 3, false, null),
  ('dishes', 4, true, null),
  ('groceries', 3, false, null),
  ('sharedCook', 3, false, null),
  ('sharedCleaning', 4, true, null),
  ('houseHelp', 3, false, null),
  ('parties', 3, true, 'parties'),
  ('nightNoise', 3, true, null),
  ('noiseTolerance', 3, true, null),
  ('alcohol', 3, true, 'alcohol'),
  ('friendsOver', 4, true, null),
  ('overnightGuests', 3, true, 'overnightGuests'),
  ('interaction', 3, true, null),
  ('smokes', 3, true, null),
  ('smokingComfort', 3, true, 'smokes'),
  ('pets', 2, true, null),
  ('petComfort', 2, true, 'pets'),
  ('workMode', 3, true, null),
  ('workHours', 3, true, null),
  ('callsAtHome', 3, false, null);

insert into private.choices (kind, name) values
  ('areas', 'Any area'),
  ('areas', 'Koramangala'),
  ('areas', 'HSR Layout'),
  ('areas', 'BTM Layout'),
  ('areas', 'Bommanahalli'),
  ('areas', 'Bellandur'),
  ('areas', 'Kadubeesanahalli'),
  ('areas', 'Marathahalli'),
  ('areas', 'Sarjapur Road'),
  ('areas', 'Haralur Road'),
  ('areas', 'Kasavanahalli'),
  ('areas', 'Whitefield'),
  ('areas', 'Brookefield'),
  ('areas', 'Kundalahalli'),
  ('areas', 'Mahadevapura'),
  ('areas', 'Hoodi'),
  ('areas', 'KR Puram'),
  ('areas', 'Indiranagar'),
  ('areas', 'Domlur'),
  ('areas', 'CV Raman Nagar'),
  ('areas', 'Ulsoor'),
  ('areas', 'MG Road'),
  ('areas', 'Richmond Town'),
  ('areas', 'Jayanagar'),
  ('areas', 'JP Nagar'),
  ('areas', 'Banashankari'),
  ('areas', 'Basavanagudi'),
  ('areas', 'Bannerghatta Road'),
  ('areas', 'Electronic City'),
  ('areas', 'Bommasandra'),
  ('areas', 'Hosa Road'),
  ('areas', 'Begur'),
  ('areas', 'Hebbal'),
  ('areas', 'Nagavara'),
  ('areas', 'Thanisandra'),
  ('areas', 'Hennur'),
  ('areas', 'Kalyan Nagar'),
  ('areas', 'Yelahanka'),
  ('areas', 'Malleshwaram'),
  ('areas', 'Rajajinagar'),
  ('areas', 'Yeshwanthpur'),
  ('areas', 'Vijayanagar'),
  ('areas', 'RR Nagar'),
  ('areas', 'Kengeri'),
  ('languages', 'English'),
  ('languages', 'Kannada'),
  ('languages', 'Hindi'),
  ('languages', 'Tamil'),
  ('languages', 'Telugu'),
  ('languages', 'Malayalam'),
  ('languages', 'Marathi'),
  ('languages', 'Bengali'),
  ('languages', 'Gujarati'),
  ('languages', 'Odia'),
  ('languages', 'Punjabi'),
  ('languages', 'Urdu'),
  ('languages', 'Assamese'),
  ('languages', 'Konkani'),
  ('languages', 'Tulu');


-- A saved home: {"answers": {id: number}, "dealBreakers": {id: true}, "picks": {"areas": [...], "languages": [...]}}
create function private.valid_home(home jsonb) returns boolean
language plpgsql stable set search_path = '' as $$
begin
  if jsonb_typeof(home) is distinct from 'object'
    or jsonb_typeof(home -> 'answers') is distinct from 'object'
    or jsonb_typeof(home -> 'dealBreakers') is distinct from 'object'
    or jsonb_typeof(home -> 'picks') is distinct from 'object'
    or exists (select 1 from jsonb_object_keys(home) k where k not in ('answers', 'dealBreakers', 'picks'))
    or exists (select 1 from jsonb_each(home -> 'picks') p
               where p.key not in ('areas', 'languages') or jsonb_typeof(p.value) <> 'array')
  then
    return false;
  end if;
  return not exists (
      select 1 from jsonb_each(home -> 'answers') a
      left join private.questions q on q.id = a.key
      where q.id is null or a.value::text !~ '^[0-9]{1,2}$' or a.value::text::int >= q.options)
    and not exists (
      select 1 from private.questions q where q.required and not (home -> 'answers') ? q.id)
    and not exists (
      select 1 from jsonb_each(home -> 'dealBreakers') d
      left join private.questions q on q.id = d.key
      where q.id is null or jsonb_typeof(d.value) <> 'boolean')
    and not exists (
      select 1 from jsonb_each(home -> 'picks') p
      cross join lateral jsonb_array_elements(p.value) item
      left join private.choices c on c.kind = p.key and to_jsonb(c.name) = item
      where c.name is null)
    and coalesce(jsonb_array_length(home -> 'picks' -> 'areas'), 0) between 1 and 60
    and coalesce(jsonb_array_length(home -> 'picks' -> 'languages'), 0) <= 30
    and (home -> 'answers' ->> 'rentMin')::int <= (home -> 'answers' ->> 'rentMax')::int;
end $$;

-- ---------------------------------------------------------------- tables
create table public.profiles (
  id uuid primary key default auth.uid() references auth.users on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 40),
  birth_date date not null,
  occupation text not null check (char_length(btrim(occupation)) between 2 and 60),
  bio text not null default '' check (char_length(bio) <= 300),
  gender text check (gender in ('woman', 'man', 'nonBinary')), -- optional, never shown to others
  open_to text[] not null default '{woman,man,nonBinary,unstated}'
    check (open_to <@ '{woman,man,nonBinary,unstated}'::text[] and cardinality(open_to) > 0),
  home jsonb not null,
  is_active boolean not null default true, -- the person can pause their profile
  is_suspended boolean not null default false, -- only the Roomie team can change this
  created_at timestamptz not null default now()
);

create table public.swipes (
  actor uuid not null references public.profiles on delete cascade,
  target uuid not null references public.profiles on delete cascade,
  liked boolean not null,
  created_at timestamptz not null default now(),
  primary key (actor, target)
);
create index on public.swipes (target);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles on delete cascade,
  user_b uuid not null references public.profiles on delete cascade,
  read_a timestamptz not null default now(),
  read_b timestamptz not null default now(),
  created_at timestamptz not null default now(),
  ended_at timestamptz,
  ended_by uuid,
  check (user_a < user_b), -- one order only, so a pair can't match twice
  unique (user_a, user_b)
);
create index on public.matches (user_b);

create table public.messages (
  id bigint generated always as identity primary key,
  match_id uuid not null references public.matches on delete cascade,
  sender uuid not null references public.profiles on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index on public.messages (match_id, id);
create index on public.messages (sender, created_at);

create table public.blocks (
  blocker uuid not null references public.profiles on delete cascade,
  blocked uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked)
);
create index on public.blocks (blocked);

create table public.reports (
  id bigint generated always as identity primary key,
  reporter uuid references public.profiles on delete set null,
  reported uuid references public.profiles on delete set null,
  reported_name text not null, -- kept if the account is deleted
  reason text not null check (reason in ('fake', 'harassment', 'scam', 'unsafe', 'other')),
  details text not null default '' check (char_length(details) <= 1000),
  status text not null default 'new',
  created_at timestamptz not null default now()
);

create function private.check_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' and (new.birth_date > current_date - interval '18 years' or new.birth_date < '1920-01-01') then
    raise exception 'You need to be 18 or older to use Roomie.';
  end if;
  if not private.valid_home(new.home) then
    raise exception 'Some answers are missing or not valid.';
  end if;
  new.name := btrim(new.name);
  new.occupation := btrim(new.occupation);
  return new;
end $$;
create trigger check_profile before insert or update on public.profiles
  for each row execute function private.check_profile();

-- ---------------------------------------------------------------- who can touch what
alter table public.profiles enable row level security;
alter table public.swipes enable row level security;
alter table public.matches enable row level security;
alter table public.messages enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;

-- Supabase gives new tables wide permissions. Remove them, then add only what's needed.
revoke all on public.profiles, public.swipes, public.matches, public.messages, public.blocks, public.reports
  from public, anon, authenticated;
grant select on public.profiles to authenticated;
grant insert (id, name, birth_date, occupation, bio, gender, open_to, home) on public.profiles to authenticated;
grant update (name, occupation, bio, gender, open_to, home, is_active) on public.profiles to authenticated;

create policy "read own profile" on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy "create own profile" on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));
create policy "edit own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
-- The other tables have no policies on purpose: only the functions below reach them.

-- ---------------------------------------------------------------- matching
-- The same rules as src/matching/compatibility.ts, in the same order.
create function private.shared_areas(a jsonb, b jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select case
    when a -> 'picks' -> 'areas' ? 'Any area' then b -> 'picks' -> 'areas'
    when b -> 'picks' -> 'areas' ? 'Any area' then a -> 'picks' -> 'areas'
    else (select coalesce(jsonb_agg(x.value order by x.ordinality), '[]')
          from jsonb_array_elements(a -> 'picks' -> 'areas') with ordinality x
          where b -> 'picks' -> 'areas' @> x.value)
  end
$$;

create function private.compare(a jsonb, b jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  rent constant int[] := '{6000,8000,10000,12000,15000,20000,25000,30000,40000}';
  x jsonb := a -> 'answers';
  y jsonb := b -> 'answers';
  item record;
  value float8;
  points float8 := 0;
  available float8 := 0;
  overlap int;
  narrowest int;
  similar_ids text[] := '{}';
  different_ids text[] := '{}';
begin
  -- Deal-breakers, in both directions. An unknown answer counts as broken.
  if exists (
    select 1 from private.questions q
    cross join (values (a, y), (b, x)) side (mine, theirs)
    where q.against is not null
      and (side.mine -> 'dealBreakers' ->> q.id)::boolean
      and side.mine -> 'answers' ? q.id
      and coalesce((side.theirs ->> q.against)::int, 99) > (side.mine -> 'answers' ->> q.id)::int
  ) then
    return '{"kind": "ruledOut"}';
  end if;

  if x ?& '{rentMin,rentMax}' and y ?& '{rentMin,rentMax}' then
    overlap := least(rent[(x ->> 'rentMax')::int + 1], rent[(y ->> 'rentMax')::int + 1])
             - greatest(rent[(x ->> 'rentMin')::int + 1], rent[(y ->> 'rentMin')::int + 1]);
    narrowest := least(rent[(x ->> 'rentMax')::int + 1] - rent[(x ->> 'rentMin')::int + 1],
                       rent[(y ->> 'rentMax')::int + 1] - rent[(y ->> 'rentMin')::int + 1]);
    if overlap < 0 then return '{"kind": "ruledOut"}'; end if;
  end if;
  if x ->> 'situation' = '0' and y ->> 'situation' = '0' then return '{"kind": "ruledOut"}'; end if;
  if coalesce(jsonb_array_length(a -> 'picks' -> 'areas'), 0) = 0
    or coalesce(jsonb_array_length(b -> 'picks' -> 'areas'), 0) = 0 then
    return '{"kind": "notEnoughInfo"}';
  end if;
  if jsonb_array_length(private.shared_areas(a, b)) = 0 then return '{"kind": "ruledOut"}'; end if;

  -- Each category's weight is split evenly between its questions.
  for item in
    select w.id, w.weight::float8 / w.share::float8 as weight, q.options
    from (values
      (1, 'bedtime', 20, 2), (2, 'wakeTime', 20, 2),
      (3, 'roomTidiness', 15, 4), (4, 'sharedCleaning', 15, 4), (5, 'dishes', 15, 4), (6, 'houseHelp', 15, 4),
      (7, 'parties', 15, 2), (8, 'nightNoise', 15, 2),
      (9, 'friendsOver', 10, 5), (10, 'overnightGuests', 10, 5), (11, 'interaction', 10, 5),
      (12, 'privacy', 10, 5), (13, 'alcohol', 10, 5),
      (14, 'kitchenFood', 10, 4), (15, 'cooking', 10, 4), (16, 'groceries', 10, 4), (17, 'sharedCook', 10, 4),
      (18, 'workMode', 10, 3), (19, 'workHours', 10, 3), (20, 'callsAtHome', 10, 3),
      (21, 'rentMax', 20, 1),
      (22, 'moveIn', 0, 1), (23, 'stay', 0, 1), (24, 'roomType', 0, 1), (25, 'bills', 0, 1)
    ) w (place, id, weight, share)
    join private.questions q on q.id = w.id
    order by w.place
  loop
    value := null;
    if item.id = 'rentMax' then
      if overlap is not null then
        value := case when narrowest = 0 then 1 else 0.5::float8 + (0.5::float8 * overlap) / narrowest end;
      end if;
    elsif item.id = 'nightNoise' then
      -- Noise only matters when it is more than the other person can live with.
      if x ?& '{nightNoise,noiseTolerance}' and y ?& '{nightNoise,noiseTolerance}' then
        value := 1 - greatest(0, (x ->> 'nightNoise')::int - (y ->> 'noiseTolerance')::int,
                                 (y ->> 'nightNoise')::int - (x ->> 'noiseTolerance')::int)::float8 / 2;
      end if;
    elsif x ? item.id and y ? item.id then
      value := 1 - abs((x ->> item.id)::int - (y ->> item.id)::int)::float8 / (item.options - 1);
    end if;
    continue when value is null; -- skipped answers never count as a match
    points := points + value * item.weight;
    available := available + item.weight;
    if value >= 0.75 then similar_ids := similar_ids || item.id; end if;
    if value <= 0.5 then different_ids := different_ids || item.id; end if;
  end loop;

  -- Pets and smoking have no weight, but a mismatch is always pointed out.
  if coalesce((x ->> 'pets')::int, 0) > coalesce((y ->> 'petComfort')::int, 99)
    or coalesce((y ->> 'pets')::int, 0) > coalesce((x ->> 'petComfort')::int, 99) then
    different_ids := 'pets'::text || different_ids;
  end if;
  if coalesce((x ->> 'smokes')::int, 0) > coalesce((y ->> 'smokingComfort')::int, 99)
    or coalesce((y ->> 'smokes')::int, 0) > coalesce((x ->> 'smokingComfort')::int, 99) then
    different_ids := 'smokes'::text || different_ids;
  end if;

  if available / 100 < 0.7 then return '{"kind": "notEnoughInfo"}'; end if;
  return jsonb_build_object('kind', 'scored', 'score', floor(100 * points / available + 0.5)::int,
    'similar', to_jsonb(similar_ids), 'different', to_jsonb(different_ids));
end $$;

-- Whether two people may be shown to each other at all. Works both ways.
create function private.can_meet(a public.profiles, b public.profiles) returns boolean
language sql stable set search_path = '' as $$
  select a.id <> b.id
    and a.is_active and b.is_active and not a.is_suspended and not b.is_suspended
    and coalesce(b.gender, 'unstated') = any (a.open_to)
    and coalesce(a.gender, 'unstated') = any (b.open_to)
    and not exists (select 1 from public.blocks k
      where (k.blocker = a.id and k.blocked = b.id) or (k.blocker = b.id and k.blocked = a.id))
$$;

-- What one person sees of another. Gender, birthday, languages that aren't shared, other areas,
-- deal-breakers and answers about food, alcohol, smoking and guests stay private.
create function private.card(me public.profiles, them public.profiles) returns jsonb
language sql stable set search_path = '' as $$
  select private.compare(me.home, them.home) || jsonb_build_object(
    'id', them.id,
    'name', them.name,
    'age', extract(year from age(them.birth_date))::int,
    'occupation', them.occupation,
    'bio', them.bio,
    'areas', private.shared_areas(me.home, them.home),
    'languages', (select coalesce(jsonb_agg(l.value order by l.ordinality), '[]')
      from jsonb_array_elements(coalesce(me.home -> 'picks' -> 'languages', '[]')) with ordinality l
      where them.home -> 'picks' -> 'languages' @> l.value),
    'answers', (select coalesce(jsonb_object_agg(e.key, e.value), '{}') from jsonb_each(them.home -> 'answers') e
      where e.key in ('situation', 'moveIn', 'stay', 'rentMin', 'rentMax', 'bedtime', 'wakeTime',
                      'roomTidiness', 'cooking', 'parties', 'workMode', 'workHours', 'interaction', 'pets')))
$$;

-- ---------------------------------------------------------------- what the app can call
create function private.me() returns public.profiles
language plpgsql stable security definer set search_path = '' as $$
declare mine public.profiles;
begin
  select * into mine from public.profiles where id = auth.uid();
  if mine.id is null then raise exception 'Finish your profile first.'; end if;
  if mine.is_suspended then raise exception 'This account is paused by the Roomie team.'; end if;
  return mine;
end $$;

create function public.discover() returns setof jsonb
language plpgsql stable security definer set search_path = '' as $$
declare mine public.profiles := private.me();
begin
  return query
    select c.card from (
      select private.card(mine, p) as card, p.created_at
      from public.profiles p
      where private.can_meet(mine, p)
        and not exists (select 1 from public.swipes s where s.actor = mine.id and s.target = p.id)
    ) c
    where c.card ->> 'kind' = 'scored'
    order by (c.card ->> 'score')::int desc, c.created_at desc
    limit 20;
end $$;

-- Returns the match id if the other person already liked you, otherwise nothing.
create function public.swipe(target uuid, liked boolean) returns uuid
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  mine public.profiles := private.me();
  them public.profiles;
  new_match uuid;
begin
  select * into them from public.profiles p where p.id = swipe.target;
  if them.id is null or not private.can_meet(mine, them)
    or private.compare(mine.home, them.home) ->> 'kind' <> 'scored' then
    raise exception 'This person isn’t available any more.';
  end if;
  if (select count(*) from public.swipes s where s.actor = mine.id and s.created_at > now() - interval '1 day') >= 200 then
    raise exception 'That’s a lot of people for one day. Come back tomorrow.';
  end if;
  -- If both people like each other at the same moment, take turns.
  perform pg_advisory_xact_lock(hashtextextended(least(mine.id, them.id)::text || greatest(mine.id, them.id)::text, 0));
  insert into public.swipes (actor, target, liked) values (mine.id, them.id, swipe.liked)
    on conflict (actor, target) do nothing;
  if swipe.liked and exists (select 1 from public.swipes s where s.actor = mine.id and s.target = them.id and s.liked)
    and exists (select 1 from public.swipes s where s.actor = them.id and s.target = mine.id and s.liked) then
    insert into public.matches (user_a, user_b) values (least(mine.id, them.id), greatest(mine.id, them.id))
      on conflict (user_a, user_b) do nothing returning id into new_match;
  end if;
  return new_match;
end $$;

-- Lets someone look again at the people they passed on.
create function public.reset_passes() returns void
language sql security definer set search_path = '' as $$
  delete from public.swipes where actor = auth.uid() and not liked
$$;

create function public.my_matches() returns setof jsonb
language plpgsql stable security definer set search_path = '' as $$
declare mine public.profiles := private.me();
begin
  return query
    select private.card(mine, p) || jsonb_build_object(
      'matchId', m.id,
      'lastMessage', last.body,
      'unread', (select count(*) from public.messages u where u.match_id = m.id and u.sender <> mine.id
        and u.created_at > case when m.user_a = mine.id then m.read_a else m.read_b end))
    from public.matches m
    join public.profiles p on p.id = case when m.user_a = mine.id then m.user_b else m.user_a end
    left join lateral (select body, created_at from public.messages g
      where g.match_id = m.id order by g.id desc limit 1) last on true
    where mine.id in (m.user_a, m.user_b) and m.ended_at is null and not p.is_suspended
    order by coalesce(last.created_at, m.created_at) desc;
end $$;

-- The open match with this id, if the person asking is in it.
create function private.my_match(wanted uuid) returns public.matches
language plpgsql stable security definer set search_path = '' as $$
declare found_match public.matches;
begin
  select * into found_match from public.matches m
    where m.id = wanted and m.ended_at is null and (private.me()).id in (m.user_a, m.user_b);
  if found_match.id is null then raise exception 'This chat has ended.'; end if;
  return found_match;
end $$;

-- Also marks the chat as read.
create function public.get_messages(match_id uuid) returns setof jsonb
language plpgsql security definer set search_path = '' as $$
declare m public.matches := private.my_match(match_id);
begin
  update public.matches set
    read_a = case when user_a = auth.uid() then now() else read_a end,
    read_b = case when user_b = auth.uid() then now() else read_b end
    where id = m.id;
  return query
    select jsonb_build_object('id', g.id, 'mine', g.sender = auth.uid(), 'body', g.body, 'at', g.created_at)
    from (select * from public.messages x where x.match_id = m.id order by x.id desc limit 200) g order by g.id;
end $$;

create function public.send_message(match_id uuid, body text) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.matches := private.my_match(match_id);
begin
  if (select count(*) from public.messages g where g.sender = auth.uid() and g.created_at > now() - interval '1 minute') >= 20 then
    raise exception 'You’re sending messages very fast. Wait a minute.';
  end if;
  insert into public.messages (match_id, sender, body) values (m.id, auth.uid(), btrim(send_message.body));
end $$;

create function public.unmatch(match_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.matches := private.my_match(match_id);
begin
  update public.matches set ended_at = now(), ended_by = auth.uid() where id = m.id;
end $$;

-- True if this person has been shown to you: you can only act on people you could have seen.
create function private.has_seen(mine public.profiles, them public.profiles) returns boolean
language sql stable set search_path = '' as $$
  select them.id is not null and mine.id <> them.id and (
    private.can_meet(mine, them)
    or exists (select 1 from public.matches m where mine.id in (m.user_a, m.user_b) and them.id in (m.user_a, m.user_b))
    or exists (select 1 from public.swipes s where s.actor = mine.id and s.target = them.id))
$$;

create function public.block_person(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  mine public.profiles := private.me();
  them public.profiles;
begin
  select * into them from public.profiles p where p.id = target;
  if not private.has_seen(mine, them) then raise exception 'This person isn’t available any more.'; end if;
  insert into public.blocks (blocker, blocked) values (mine.id, them.id) on conflict do nothing;
  update public.matches set ended_at = now(), ended_by = mine.id
    where user_a = least(mine.id, them.id) and user_b = greatest(mine.id, them.id) and ended_at is null;
end $$;

create function public.my_blocks() returns setof jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'name', p.name)
  from public.blocks b join public.profiles p on p.id = b.blocked
  where b.blocker = auth.uid() order by b.created_at desc
$$;

create function public.unblock_person(target uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.blocks where blocker = auth.uid() and blocked = target
$$;

create function public.report_person(target uuid, reason text, details text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  mine public.profiles := private.me();
  them public.profiles;
begin
  select * into them from public.profiles p where p.id = target;
  if not private.has_seen(mine, them) then raise exception 'This person isn’t available any more.'; end if;
  if (select count(*) from public.reports r where r.reporter = mine.id and r.created_at > now() - interval '1 day') >= 20 then
    raise exception 'You’ve sent many reports today. Please try again tomorrow.';
  end if;
  insert into public.reports (reporter, reported, reported_name, reason, details)
    values (mine.id, them.id, them.name, report_person.reason, btrim(report_person.details));
end $$;

-- Deletes the login and, through it, the profile, likes, matches and messages.
create function public.delete_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid()
$$;

-- Only signed-in people can call these, and nobody can call the private ones.
revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.discover(), public.swipe(uuid, boolean), public.reset_passes(),
  public.my_matches(), public.get_messages(uuid), public.send_message(uuid, text), public.unmatch(uuid),
  public.block_person(uuid), public.my_blocks(), public.unblock_person(uuid),
  public.report_person(uuid, text, text), public.delete_account() from public, anon;
grant execute on function public.discover(), public.swipe(uuid, boolean), public.reset_passes(),
  public.my_matches(), public.get_messages(uuid), public.send_message(uuid, text), public.unmatch(uuid),
  public.block_person(uuid), public.my_blocks(), public.unblock_person(uuid),
  public.report_person(uuid, text, text), public.delete_account() to authenticated;
