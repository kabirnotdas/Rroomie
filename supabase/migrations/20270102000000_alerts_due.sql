-- Lets the alert sender check its key first, and run only when there is something to send.
create function public.is_alert_key(key text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.alert_key k where k.key = is_alert_key.key)
$$;
revoke execute on function public.is_alert_key(text) from public, anon, authenticated;
grant execute on function public.is_alert_key(text) to service_role;

-- The same conditions as take_alerts, without changing anything.
create function private.alerts_due() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.outbox where created_at > now() - interval '1 day')
    or exists (
      select 1 from public.matches m
      cross join lateral (values (m.user_a, m.user_b, m.read_a, m.alerted_a),
                                 (m.user_b, m.user_a, m.read_b, m.alerted_b)) side (person, other, read, alerted)
      join public.profiles p on p.id = side.person and p.email_alerts and not p.is_suspended
      join public.profiles o on o.id = side.other and not o.is_suspended
      where m.ended_at is null and (side.alerted is null or side.alerted < side.read)
        and exists (select 1 from public.messages g where g.match_id = m.id and g.sender = side.other
          and g.created_at > side.read and g.created_at < now() - interval '5 minutes'))
    or (extract(hour from now() at time zone 'Asia/Kolkata') between 9 and 20 and exists (
      select 1 from public.profiles p
      where p.email_alerts and p.is_active and not p.is_suspended and cardinality(p.photos) >= 2
        and p.fits_alert_at < now() - interval '1 day'
        and exists (select 1 from public.profiles n where n.visible_at > p.fits_alert_at and n.id <> p.id)))
$$;
revoke execute on function private.alerts_due() from public, anon, authenticated;
