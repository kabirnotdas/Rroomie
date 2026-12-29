-- People from other areas come after people from the same ones, likes you've sent
-- are listed, and the team can act on reports inside the app.

-- Not sharing an area no longer rules people out, and email alerts still count only shared areas.
do $do$
declare
  before text := pg_get_functiondef('private.compare(jsonb, jsonb)'::regprocedure);
  after text := replace(before,
    $x$  if jsonb_array_length(private.shared_areas(a, b)) = 0 then return '{"kind": "ruledOut"}'; end if;$x$, '');
begin
  if before = after then raise exception 'compare has changed'; end if;
  execute after;
  before := pg_get_functiondef('public.take_alerts(text)'::regprocedure);
  after := replace(before, $x$n.home) ->> 'kind' = 'scored'$x$,
    $x$n.home) ->> 'kind' = 'scored'
          and private.shared_areas((item.profile).home, n.home) <> '[]'$x$);
  if before = after then raise exception 'take_alerts has changed'; end if;
  execute after;
end $do$;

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
    -- Only when you share none, so you can see where they want to live instead.
    'otherAreas', case when private.shared_areas(me.home, them.home) = '[]' then them.home -> 'picks' -> 'areas' else '[]' end,
    'languages', (select coalesce(jsonb_agg(l.value order by l.ordinality), '[]')
      from jsonb_array_elements(coalesce(me.home -> 'picks' -> 'languages', '[]')) with ordinality l
      where them.home -> 'picks' -> 'languages' @> l.value),
    'answers', (select coalesce(jsonb_object_agg(e.key, e.value), '{}') from jsonb_each(them.home -> 'answers') e
      where e.key in ('situation', 'moveIn', 'stay', 'rentMin', 'rentMax', 'bedtime', 'wakeTime',
                      'roomTidiness', 'cooking', 'parties', 'workMode', 'workHours', 'interaction', 'pets')))
$$;

create or replace function public.discover() returns setof jsonb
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
    order by (c.card -> 'areas' <> '[]') desc, (c.card ->> 'score')::int desc, c.created_at desc
    limit 20;
end $$;

-- People you liked who haven't matched with you. It doesn't say whether they passed or haven't looked.
create function public.my_likes() returns setof jsonb
language plpgsql stable security definer set search_path = '' as $$
declare mine public.profiles := private.me();
begin
  return query
    select private.card(mine, p) from public.swipes s join public.profiles p on p.id = s.target
    where s.actor = mine.id and s.liked and private.can_meet(mine, p)
      and private.compare(mine.home, p.home) ->> 'kind' = 'scored'
      and not exists (select 1 from public.matches m
        where m.user_a = least(mine.id, p.id) and m.user_b = greatest(mine.id, p.id))
    order by s.created_at desc limit 50;
end $$;

-- ---------------------------------------------------------------- reports, for the team
create or replace function public.photo_check_status() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'status', case when p.photos_checked_at is not null then 'checked'
      when c.status in ('waiting', 'declined') then c.status else 'none' end,
    'toReview', case when private.is_admin() then
      (select count(*) from public.photo_checks w where w.status = 'waiting') else 0 end,
    'reports', case when private.is_admin() then
      (select count(*) from public.reports r where r.status = 'new') else 0 end,
    'isTeam', private.is_admin())
  from public.profiles p left join public.photo_checks c on c.person = p.id where p.id = auth.uid()
$$;

-- The oldest open report, with the profile and the last messages between the two people.
create function public.next_report() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Only the Roomie team can do this.'; end if;
  return (select jsonb_build_object(
      'id', r.id, 'reason', r.reason, 'details', r.details, 'at', r.created_at,
      'name', r.reported_name, 'by', coalesce(a.name, 'Someone who left'),
      'person', p.id, 'photos', coalesce(to_jsonb(p.photos), '[]'), 'occupation', p.occupation, 'bio', p.bio,
      'total', (select count(distinct x.reporter) from public.reports x where x.reported = p.id),
      'messages', (select coalesce(jsonb_agg(jsonb_build_object('mine', g.sender = p.id, 'body', g.body) order by g.id), '[]')
        from (select m.* from public.messages m join public.matches t on t.id = m.match_id
          where t.user_a = least(a.id, p.id) and t.user_b = greatest(a.id, p.id) order by m.id desc limit 30) g))
    from public.reports r left join public.profiles p on p.id = r.reported left join public.profiles a on a.id = r.reporter
    where r.status = 'new' order by r.created_at limit 1);
end $$;

create function public.decide_report(report bigint, suspend boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare target uuid;
begin
  if not private.is_admin() then raise exception 'Only the Roomie team can do this.'; end if;
  select r.reported into target from public.reports r where r.id = report and r.status = 'new' for update;
  if not found then raise exception 'This report is already closed.'; end if;
  if suspend then
    if exists (select 1 from private.admins where id = target) then raise exception 'You can’t suspend someone on the team.'; end if;
    update public.profiles set is_suspended = true where id = target;
    update public.reports set status = 'suspended' where id = report or (reported = target and status = 'new');
  else
    update public.reports set status = 'closed' where id = report;
  end if;
end $$;

create function public.suspended_people() returns setof jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Only the Roomie team can do this.'; end if;
  return query select jsonb_build_object('id', p.id, 'name', p.name) from public.profiles p where p.is_suspended order by p.name;
end $$;

create function public.restore_person(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Only the Roomie team can do this.'; end if;
  update public.profiles set is_suspended = false where id = target;
end $$;

revoke execute on function public.my_likes(), public.next_report(), public.decide_report(bigint, boolean),
  public.suspended_people(), public.restore_person(uuid) from public, anon;
grant execute on function public.my_likes(), public.next_report(), public.decide_report(bigint, boolean),
  public.suspended_people(), public.restore_person(uuid) to authenticated;
