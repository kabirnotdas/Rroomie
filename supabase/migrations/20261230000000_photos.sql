-- Profile photos (at least 2), and a check that a live selfie shows the same person.
--
-- Photos are private files. Someone can only open the photos of people Roomie
-- would show them, or has matched them with. Selfies are only for the Roomie team,
-- and are deleted once checked.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('photos', 'photos', false, 1500000, '{image/jpeg}'),
  ('selfies', 'selfies', false, 1500000, '{image/jpeg}');

alter table public.profiles
  add photos text[] not null default '{}', -- files in the photos bucket, named "<user id>/<random id>.jpg"
  add photos_checked_at timestamptz; -- set when the team approves; cleared when photos change
grant insert (photos), update (photos) on public.profiles to authenticated;

-- People who may check selfies. Add someone in the SQL Editor:
-- insert into private.admins values ('<user id>');
create table private.admins (id uuid primary key references auth.users on delete cascade);
create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.admins where id = auth.uid())
$$;

create table public.photo_checks (
  person uuid primary key references public.profiles on delete cascade,
  pose int not null, -- which pose we asked for, so an old photo can't be used
  started_at timestamptz not null default now(),
  selfie text,
  status text not null default 'started' check (status in ('started', 'waiting', 'declined'))
);
alter table public.photo_checks enable row level security; -- no policies: only the functions below reach it
revoke all on public.photo_checks from public, anon, authenticated;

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
    if tg_op = 'UPDATE' then delete from public.photo_checks where person = new.id; end if;
  end if;
  new.name := btrim(new.name);
  new.occupation := btrim(new.occupation);
  return new;
end $$;

-- Profiles without photos stay hidden until the person adds them.
create or replace function private.can_meet(a public.profiles, b public.profiles) returns boolean
language sql stable set search_path = '' as $$
  select a.id <> b.id
    and a.is_active and b.is_active and not a.is_suspended and not b.is_suspended
    and cardinality(a.photos) >= 2 and cardinality(b.photos) >= 2
    and coalesce(b.gender, 'unstated') = any (a.open_to)
    and coalesce(a.gender, 'unstated') = any (b.open_to)
    and not exists (select 1 from public.blocks k
      where (k.blocker = a.id and k.blocked = b.id) or (k.blocker = b.id and k.blocked = a.id))
$$;

create or replace function private.card(me public.profiles, them public.profiles) returns jsonb
language sql stable set search_path = '' as $$
  select private.compare(me.home, them.home) || jsonb_build_object(
    'id', them.id,
    'name', them.name,
    'age', extract(year from age(them.birth_date))::int,
    'occupation', them.occupation,
    'bio', them.bio,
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

-- ---------------------------------------------------------------- who can open which file
create function private.can_view_photo(file text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  mine public.profiles;
  them public.profiles;
begin
  if split_part(file, '/', 1) = auth.uid()::text then return true; end if;
  select * into them from public.profiles p where p.id::text = split_part(file, '/', 1) and file = any (p.photos);
  if them.id is null then return false; end if;
  if private.is_admin() then return true; end if;
  select * into mine from public.profiles p where p.id = auth.uid();
  if mine.id is null or mine.is_suspended or them.is_suspended then return false; end if;
  return exists (select 1 from public.matches m
      where m.user_a = least(mine.id, them.id) and m.user_b = greatest(mine.id, them.id) and m.ended_at is null)
    or (private.can_meet(mine, them) and private.compare(mine.home, them.home) ->> 'kind' = 'scored');
end $$;

create function private.can_add_file(bucket text, file text) returns boolean
language sql stable security definer set search_path = '' as $$
  select file ~ ('^' || auth.uid()::text || '/[0-9a-f-]{36}\.jpg$')
    and (select count(*) from storage.objects o
      where o.bucket_id = bucket and o.name like auth.uid()::text || '/%') < 12
    and (bucket = 'photos' or exists (select 1 from public.photo_checks c
      where c.person = auth.uid() and c.status = 'started' and c.started_at > now() - interval '10 minutes'))
$$;

create policy "add own photos" on storage.objects for insert to authenticated
  with check (bucket_id in ('photos', 'selfies') and private.can_add_file(bucket_id, name));
create policy "see photos of people you could meet" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and private.can_view_photo(name));
create policy "see own selfie, or check selfies" on storage.objects for select to authenticated
  using (bucket_id = 'selfies' and (split_part(name, '/', 1) = (select auth.uid())::text or private.is_admin()));
-- Photos still on a profile can't be deleted, so nobody can empty a profile that was approved.
create policy "delete own unused files" on storage.objects for delete to authenticated
  using (bucket_id in ('photos', 'selfies') and split_part(name, '/', 1) = (select auth.uid())::text
    and not exists (select 1 from public.profiles p where p.id = (select auth.uid()) and storage.objects.name = any (p.photos)));
create policy "delete checked selfies" on storage.objects for delete to authenticated
  using (bucket_id = 'selfies' and private.is_admin());

-- ---------------------------------------------------------------- checking that photos match a live selfie
-- Returns the pose to copy. Asking again picks a new pose.
create function public.start_photo_check() returns int
language plpgsql security definer set search_path = '' as $$
declare
  mine public.profiles := private.me();
  chosen int := floor(random() * 5)::int; -- the poses are listed in src/photos/poses.ts
begin
  if cardinality(mine.photos) < 2 then raise exception 'Add your photos first.'; end if;
  insert into public.photo_checks (person, pose) values (mine.id, chosen)
    on conflict (person) do update set pose = chosen, started_at = now(), selfie = null, status = 'started';
  return chosen;
end $$;

create function public.send_photo_check(selfie text) returns void
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare mine public.profiles := private.me();
begin
  if send_photo_check.selfie not like mine.id::text || '/%' or not exists (
    select 1 from storage.objects o where o.bucket_id = 'selfies' and o.name = send_photo_check.selfie) then
    raise exception 'The selfie didn’t upload. Please try again.';
  end if;
  update public.photo_checks c set selfie = send_photo_check.selfie, status = 'waiting'
    where c.person = mine.id and c.status = 'started' and c.started_at > now() - interval '10 minutes';
  if not found then raise exception 'That took too long. Please start again.'; end if;
end $$;

-- 'none', 'waiting', 'declined' or 'checked', and how many selfies wait for you if you're on the team.
create function public.photo_check_status() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'status', case when p.photos_checked_at is not null then 'checked'
      when c.status in ('waiting', 'declined') then c.status else 'none' end,
    'toReview', case when private.is_admin() then
      (select count(*) from public.photo_checks w where w.status = 'waiting') else 0 end,
    'isTeam', private.is_admin())
  from public.profiles p left join public.photo_checks c on c.person = p.id where p.id = auth.uid()
$$;

create function public.next_photo_check() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Only the Roomie team can do this.'; end if;
  return (select jsonb_build_object('person', p.id, 'name', p.name, 'pose', c.pose, 'photos', to_jsonb(p.photos), 'selfie', c.selfie)
    from public.photo_checks c join public.profiles p on p.id = c.person
    where c.status = 'waiting' order by c.started_at limit 1);
end $$;

-- Takes the photos and selfie that were looked at, so nothing can be swapped in between.
create function public.decide_photo_check(target uuid, seen_photos text[], seen_selfie text, approved boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Only the Roomie team can do this.'; end if;
  perform 1 from public.profiles p join public.photo_checks c on c.person = p.id
    where p.id = target and p.photos = seen_photos and c.status = 'waiting' and c.selfie = seen_selfie for update;
  if not found then raise exception 'This person changed their photos. Look again.'; end if;
  if approved then
    delete from public.photo_checks where person = target;
    update public.profiles set photos_checked_at = now() where id = target;
  else
    update public.photo_checks set status = 'declined', selfie = null where person = target;
  end if;
end $$;

revoke execute on function private.is_admin(), private.can_view_photo(text), private.can_add_file(text, text)
  from public, anon;
grant execute on function private.is_admin(), private.can_view_photo(text), private.can_add_file(text, text)
  to authenticated; -- the file rules above run as the person asking
revoke execute on function public.start_photo_check(), public.send_photo_check(text), public.photo_check_status(),
  public.next_photo_check(), public.decide_photo_check(uuid, text[], text, boolean) from public, anon;
grant execute on function public.start_photo_check(), public.send_photo_check(text), public.photo_check_status(),
  public.next_photo_check(), public.decide_photo_check(uuid, text[], text, boolean) to authenticated;
