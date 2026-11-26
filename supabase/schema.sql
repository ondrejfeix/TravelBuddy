-- =============================================================================
-- TravelBuddy – test database for Supabase.
-- Run ONCE in Supabase › SQL Editor › New query › paste all › Run.
--
-- Tables (the app's mapping is in js/core/model.js):
--   profiles      one per account (created automatically on sign-up)
--   trips         one per trip; `data` = the trip without members and collections
--   trip_members  who is on which trip (role, joined / invited); invited by email
--                 without an account = email set, user_id empty until they sign up
--   records       one row per item of a trip collection (packing item, expense,
--                 day, place, …); `kind` = the collection, `data` = the item
--   invitations   in-app invitations shown on the invited person's Home page
--
-- Access rules (row level security): you see trips you are a member of
-- (joined or invited); joined members can change them; organisers and
-- co-organisers manage people; only the organiser changes roles or deletes
-- the trip. Finer rules (e.g. only managers add packing items) are enforced by
-- the app only in this test version.
-- =============================================================================

-- ---------- tables -----------------------------------------------------------
create table public.profiles (
    id          uuid primary key references auth.users (id) on delete cascade,
    name        text not null default '',
    email       text not null default '',
    color       text not null default '#24563F',
    created_at  timestamptz not null default now()
);

create table public.trips (
    id          text primary key,
    created_by  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
    invite_code text,                       -- copied from data.settings.inviteCode
    data        jsonb not null default '{}',
    created_at  timestamptz not null default now(),
    updated_at  timestamptz not null default now()
);
create unique index trips_invite_code_key on public.trips (lower(invite_code)) where invite_code is not null;

create table public.trip_members (
    seq         bigint generated always as identity primary key,  -- keeps the order
    trip_id     text not null references public.trips (id) on delete cascade,
    user_id     uuid references public.profiles (id) on delete cascade,
    email       text,
    role        text not null default 'member' check (role in ('organiser', 'co-organiser', 'member')),
    status      text not null default 'joined' check (status in ('joined', 'invited')),
    data        jsonb not null default '{}',
    created_at  timestamptz not null default now(),
    constraint trip_members_who check (user_id is not null or email is not null),
    constraint trip_members_user_key unique (trip_id, user_id),
    constraint trip_members_email_key unique (trip_id, email)
);
create index trip_members_user_idx on public.trip_members (user_id);

create table public.records (
    trip_id     text not null references public.trips (id) on delete cascade,
    kind        text not null,
    id          text not null,
    pos         double precision not null default 0,
    data        jsonb not null default '{}',
    updated_by  uuid default auth.uid(),
    updated_at  timestamptz not null default now(),
    primary key (trip_id, kind, id)
);

create table public.invitations (
    id          text primary key,
    trip_id     text not null references public.trips (id) on delete cascade,
    from_user   uuid references public.profiles (id) on delete set null,
    to_user     uuid references public.profiles (id) on delete cascade,
    to_email    text,
    status      text not null default 'pending',
    at          text,
    data        jsonb not null default '{}',
    created_at  timestamptz not null default now()
);
create index invitations_to_user_idx on public.invitations (to_user);
create index invitations_trip_idx on public.invitations (trip_id);

-- ---------- helper functions (used by the access rules) ----------------------
-- my role on a trip: 'organiser' | 'co-organiser' | 'member' when joined,
-- 'invited' when invited, null when not on the trip
create function public.my_role(t text) returns text
language sql stable security definer set search_path = '' as $$
    select case when m.status = 'joined' then m.role else 'invited' end
    from public.trip_members m where m.trip_id = t and m.user_id = auth.uid()
$$;
create function public.is_member(t text) returns boolean
language sql stable security definer set search_path = '' as $$ select public.my_role(t) is not null $$;
create function public.is_joined(t text) returns boolean
language sql stable security definer set search_path = '' as $$ select coalesce(public.my_role(t) in ('organiser', 'co-organiser', 'member'), false) $$;
create function public.is_manager(t text) returns boolean
language sql stable security definer set search_path = '' as $$ select coalesce(public.my_role(t) in ('organiser', 'co-organiser'), false) $$;
create function public.is_organiser(t text) returns boolean
language sql stable security definer set search_path = '' as $$ select coalesce(public.my_role(t) = 'organiser', false) $$;
-- do I share a trip with this person (so I may see their name)?
create function public.shares_trip(other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
    select exists (
        select 1 from public.trip_members a join public.trip_members b on a.trip_id = b.trip_id
        where a.user_id = auth.uid() and b.user_id = other)
$$;

-- ---------- triggers ---------------------------------------------------------
-- a new account gets a profile, and invitations sent to its email become its own
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
    insert into public.profiles (id, name, email, color)
    values (new.id,
            coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), split_part(new.email, '@', 1)),
            lower(new.email),
            coalesce(nullif(new.raw_user_meta_data ->> 'color', ''), '#24563F'));
    update public.trip_members m set user_id = new.id, email = null
     where m.user_id is null and lower(m.email) = lower(new.email)
       and not exists (select 1 from public.trip_members x where x.trip_id = m.trip_id and x.user_id = new.id);
    update public.invitations set to_user = new.id, to_email = null
     where to_user is null and lower(to_email) = lower(new.email);
    return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
    for each row execute function public.handle_new_user();

-- trips: keep invite_code and updated_at in step with the data
create function public.trips_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
    new.invite_code := nullif(new.data -> 'settings' ->> 'inviteCode', '');
    new.updated_at := now();
    return new;
end $$;
create trigger trips_touch before insert or update on public.trips
    for each row execute function public.trips_touch();

-- records: who changed it last, and when
create function public.records_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
    new.updated_at := now();
    new.updated_by := auth.uid();
    return new;
end $$;
create trigger records_touch before insert or update on public.records
    for each row execute function public.records_touch();

-- members: an email that belongs to an account becomes that account; only the
-- organiser gives roles other than member (the trip creator makes themselves organiser)
create function public.members_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
    uid uuid;
begin
    if tg_op = 'INSERT' then
        new.email := lower(nullif(trim(new.email), ''));
        if new.user_id is null and new.email is not null then
            select p.id into uid from public.profiles p where lower(p.email) = new.email;
            if uid is not null then
                if exists (select 1 from public.trip_members x where x.trip_id = new.trip_id and x.user_id = uid) then
                    return null;   -- already on the trip: nothing to add
                end if;
                new.user_id := uid; new.email := null;
            end if;
        end if;
        if new.role <> 'member' and auth.uid() is not null
           and coalesce(public.my_role(new.trip_id), '') <> 'organiser'
           and not (new.user_id = auth.uid() and new.role = 'organiser'
                    and exists (select 1 from public.trips t where t.id = new.trip_id and t.created_by = auth.uid())) then
            raise exception 'Only the organiser can give this role';
        end if;
    elsif tg_op = 'UPDATE' then
        if new.role is distinct from old.role and auth.uid() is not null
           and coalesce(public.my_role(new.trip_id), '') <> 'organiser' then
            raise exception 'Only the organiser can change roles';
        end if;
    end if;
    return new;
end $$;
create trigger members_guard before insert or update on public.trip_members
    for each row execute function public.members_guard();

-- invitations by email: resolve to an existing account
create function public.invitations_resolve() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
    new.to_email := lower(nullif(trim(new.to_email), ''));
    if new.to_user is null and new.to_email is not null then
        select p.id into new.to_user from public.profiles p where lower(p.email) = new.to_email;
        if new.to_user is not null then new.to_email := null; end if;
    end if;
    return new;
end $$;
create trigger invitations_resolve before insert on public.invitations
    for each row execute function public.invitations_resolve();

-- ---------- join a trip with an invite link / code ---------------------------
create function public.join_trip(invite_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare
    t public.trips;
    m public.trip_members;
    until text;
begin
    if auth.uid() is null then raise exception 'not signed in'; end if;
    select * into t from public.trips where lower(trips.invite_code) = lower(trim(join_trip.invite_code));
    if not found then raise exception 'not_found'; end if;
    select * into m from public.trip_members where trip_id = t.id and user_id = auth.uid();
    if found and m.status = 'joined' then return t.id; end if;
    until := t.data -> 'settings' ->> 'inviteValidUntil';
    if m.seq is null and until ~ '^\d{4}-\d{2}-\d{2}$' and until::date < current_date then
        raise exception 'expired';
    end if;
    if m.seq is not null then
        update public.trip_members set status = 'joined' where seq = m.seq;
    else
        insert into public.trip_members (trip_id, user_id, role, status) values (t.id, auth.uid(), 'member', 'joined');
    end if;
    update public.invitations set status = 'accepted' where trip_id = t.id and to_user = auth.uid() and status = 'pending';
    return t.id;
end $$;

-- ---------- access rules -----------------------------------------------------
alter table public.profiles     enable row level security;
alter table public.trips        enable row level security;
alter table public.trip_members enable row level security;
alter table public.records      enable row level security;
alter table public.invitations  enable row level security;

create policy "profiles: me and people I travel with" on public.profiles for select to authenticated
    using (id = (select auth.uid()) or public.shares_trip(id));
create policy "profiles: edit my own" on public.profiles for update to authenticated
    using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "trips: members see" on public.trips for select to authenticated
    using (public.is_member(id) or created_by = (select auth.uid()));
create policy "trips: anyone creates their own" on public.trips for insert to authenticated
    with check (created_by = (select auth.uid()));
create policy "trips: joined members edit" on public.trips for update to authenticated
    using (public.is_joined(id)) with check (public.is_joined(id));
create policy "trips: organiser deletes" on public.trips for delete to authenticated
    using (public.is_organiser(id));

create policy "members: members see" on public.trip_members for select to authenticated
    using (public.is_member(trip_id) or user_id = (select auth.uid()));
create policy "members: managers add, creator adds self" on public.trip_members for insert to authenticated
    with check (public.is_manager(trip_id)
        or (user_id = (select auth.uid())
            and exists (select 1 from public.trips t where t.id = trip_id and t.created_by = (select auth.uid()))));
create policy "members: managers or self change" on public.trip_members for update to authenticated
    using (public.is_manager(trip_id) or user_id = (select auth.uid()))
    with check (public.is_manager(trip_id) or user_id = (select auth.uid()));
create policy "members: managers remove, anyone leaves" on public.trip_members for delete to authenticated
    using (public.is_manager(trip_id) or user_id = (select auth.uid()));

create policy "records: members see" on public.records for select to authenticated
    using (public.is_member(trip_id));
create policy "records: joined members add" on public.records for insert to authenticated
    with check (public.is_joined(trip_id));
create policy "records: joined members change" on public.records for update to authenticated
    using (public.is_joined(trip_id)) with check (public.is_joined(trip_id));
create policy "records: joined members delete" on public.records for delete to authenticated
    using (public.is_joined(trip_id));

create policy "invitations: invitee and members see" on public.invitations for select to authenticated
    using (to_user = (select auth.uid()) or from_user = (select auth.uid()) or public.is_member(trip_id));
create policy "invitations: managers send" on public.invitations for insert to authenticated
    with check (public.is_manager(trip_id));
create policy "invitations: managers or invitee change" on public.invitations for update to authenticated
    using (public.is_manager(trip_id) or to_user = (select auth.uid()))
    with check (public.is_manager(trip_id) or to_user = (select auth.uid()));
create policy "invitations: managers or invitee delete" on public.invitations for delete to authenticated
    using (public.is_manager(trip_id) or to_user = (select auth.uid()));

-- ---------- rights for signed-in users only ----------------------------------
revoke all on public.profiles, public.trips, public.trip_members, public.records, public.invitations from anon;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.trips, public.trip_members, public.records, public.invitations to authenticated;
revoke execute on function public.join_trip(text) from public, anon;
grant execute on function public.join_trip(text) to authenticated;

-- ---------- live updates -----------------------------------------------------
alter publication supabase_realtime add table public.trips, public.trip_members, public.records, public.invitations, public.profiles;

-- =============================================================================
-- To start again from nothing (deletes ALL trips; accounts stay), run:
--   drop table if exists public.records, public.invitations, public.trip_members, public.trips, public.profiles cascade;
--   drop function if exists public.handle_new_user, public.trips_touch, public.records_touch, public.members_guard,
--        public.invitations_resolve, public.join_trip, public.shares_trip, public.is_organiser, public.is_manager,
--        public.is_joined, public.is_member, public.my_role cascade;
-- then run this whole file again. (Existing accounts then have no profile:
-- delete them in Authentication › Users too.)
-- =============================================================================
