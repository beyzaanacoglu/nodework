-- ============================================================================
-- NODEWORK — Complete Supabase PostgreSQL Schema, RLS Policies & Storage
-- Run this entire script ONCE in Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. PROFILES
create table if not exists public.profiles (
  uid uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text not null,
  photo_url text default '',
  title text default '',
  company text default '',
  bio text default '',
  phone text default '',
  linkedin_url text default '',
  active_event_id uuid,
  network_pts integer not null default 0,
  created_at bigint not null default (extract(epoch from now()) * 1000)::bigint,
  updated_at bigint not null default (extract(epoch from now()) * 1000)::bigint
);

-- 2. CONNECTIONS (SHARED DATA PLANE — visible ONLY to participant_a & participant_b)
create table if not exists public.connections (
  id text primary key,
  participant_a uuid not null references public.profiles(uid) on delete cascade,
  participant_b uuid not null references public.profiles(uid) on delete cascade,
  handshake_method text not null default 'qr',
  created_at bigint not null,
  last_interaction_at bigint not null,
  meeting_location jsonb,
  meeting_context text default '',
  met_at_event_id uuid,
  met_at_event_title text,
  connected_via text default 'qr_scan',
  connected_source_label text,
  connected_at bigint,
  shared_photos jsonb not null default '{}'::jsonb,
  shared_tags jsonb not null default '[]'::jsonb,
  timeline jsonb not null default '{}'::jsonb
);
create index if not exists idx_connections_a on public.connections(participant_a);
create index if not exists idx_connections_b on public.connections(participant_b);

-- 3. PRIVATE NOTES (STRICTLY PRIVATE PLANE — visible ONLY to auth.uid() = user_id)
create table if not exists public.private_notes (
  user_id uuid not null references public.profiles(uid) on delete cascade,
  connection_id text not null references public.connections(id) on delete cascade,
  personal_notes text not null default '',
  inspiration_quotes jsonb not null default '{}'::jsonb,
  audio_memos jsonb not null default '{}'::jsonb,
  private_tags jsonb not null default '[]'::jsonb,
  private_timeline jsonb not null default '{}'::jsonb,
  priority text not null default 'normal',
  updated_at bigint not null default (extract(epoch from now()) * 1000)::bigint,
  primary key (user_id, connection_id)
);

-- 4. FOCUS PINS (Pin favorite contacts to the 7-8 orbital Focus Network)
create table if not exists public.focus_pins (
  user_id uuid not null references public.profiles(uid) on delete cascade,
  connection_id text not null references public.connections(id) on delete cascade,
  pinned_at bigint not null default (extract(epoch from now()) * 1000)::bigint,
  primary key (user_id, connection_id)
);

-- 5. HANDSHAKE SESSIONS (Bilateral QR & 6-Digit Code Mutual Consent)
create table if not exists public.handshake_sessions (
  session_id uuid primary key default gen_random_uuid(),
  code text not null,
  method text not null default 'qr',
  initiator_uid uuid not null references public.profiles(uid) on delete cascade,
  initiator_name text not null,
  initiator_photo_url text default '',
  responder_uid uuid references public.profiles(uid) on delete set null,
  responder_name text default '',
  responder_photo_url text default '',
  initiator_approved boolean not null default false,
  responder_approved boolean not null default false,
  status text not null default 'waiting',
  connection_id text,
  meeting_location jsonb,
  meeting_context text default '',
  created_at bigint not null,
  expires_at bigint not null
);
create index if not exists idx_handshake_code on public.handshake_sessions(code);

-- 6. FOLLOW-UP REMINDERS
create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(uid) on delete cascade,
  connection_id text not null,
  peer_uid uuid not null,
  peer_name text not null,
  peer_linkedin_url text default '',
  type text not null,
  title text not null,
  body text not null,
  scheduled_for bigint not null,
  notification_id text,
  completed boolean not null default false,
  created_at bigint not null default (extract(epoch from now()) * 1000)::bigint
);
create index if not exists idx_reminders_user on public.reminders(user_id);

-- 7. SCANNED BUSINESS CARDS (OCR Contacts)
create table if not exists public.scanned_contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(uid) on delete cascade,
  card_hash text not null,
  full_name text not null,
  title text default '',
  company text default '',
  email text default '',
  phone text default '',
  linkedin_url text default '',
  website text default '',
  seniority text not null default 'peer',
  event_id uuid,
  event_name text,
  location_tag jsonb,
  personal_notes text default '',
  points_awarded integer not null default 0,
  created_at bigint not null default (extract(epoch from now()) * 1000)::bigint
);
create index if not exists idx_scanned_user on public.scanned_contacts(user_id);

-- 8. EVENT ARENA (Isolated Event Rooms, GPS Check-In, Leaderboard & Crowd Verification)
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text default '',
  venue_name text not null,
  city text default '',
  coordinates jsonb,
  geofence_radius_meters integer not null default 500,
  starts_at bigint not null,
  ends_at bigint not null,
  created_by uuid not null references public.profiles(uid) on delete cascade,
  attendee_count integer not null default 0,
  role_breakdown jsonb not null default '{"c_level":0,"leadership":0,"senior":0,"peer":0}'::jsonb,
  created_at bigint not null default (extract(epoch from now()) * 1000)::bigint
);

create table if not exists public.event_checkins (
  event_id uuid not null references public.events(id) on delete cascade,
  uid uuid not null references public.profiles(uid) on delete cascade,
  display_name text not null,
  photo_url text default '',
  title text default '',
  company text default '',
  seniority text not null default 'peer',
  checked_in_at bigint not null,
  gps_verified boolean not null default false,
  peer_confirmations_count integer not null default 0,
  confirmed_by jsonb not null default '{}'::jsonb,
  networked_count integer not null default 0,
  is_crowd_verified boolean not null default false,
  primary key (event_id, uid)
);

create table if not exists public.event_leaderboard (
  event_id uuid not null references public.events(id) on delete cascade,
  uid uuid not null references public.profiles(uid) on delete cascade,
  display_name text not null,
  photo_url text default '',
  score integer not null default 0,
  tier text not null default 'red_dwarf',
  connections_count integer not null default 0,
  c_level_count integer not null default 0,
  updated_at bigint not null,
  primary key (event_id, uid)
);

create table if not exists public.event_verified_cards (
  event_id uuid not null references public.events(id) on delete cascade,
  card_hash text not null,
  display_name text not null,
  title text default '',
  company text default '',
  seniority text not null default 'peer',
  verified_by_count integer not null default 1,
  added_to_network_count integer not null default 1,
  is_crowd_verified boolean not null default false,
  first_seen_at bigint not null,
  last_seen_at bigint not null,
  primary key (event_id, card_hash)
);

create table if not exists public.event_scored_hashes (
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(uid) on delete cascade,
  target_hash text not null,
  points integer not null default 0,
  scored_at bigint not null,
  primary key (event_id, user_id, target_hash)
);

-- 9. ORBIT FEED (Event-Scoped, Attendee-Exclusive Live Updates & Read-Only Archive)
create table if not exists public.feed_posts (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  author_uid uuid not null references public.profiles(uid) on delete cascade,
  author_name text not null,
  author_title text default '',
  author_company text default '',
  author_tier text not null default 'red_dwarf',
  event_tag text,
  body text not null,
  photo_url text,
  resonates_count integer not null default 0,
  comments_count integer not null default 0,
  created_at bigint not null default (extract(epoch from now()) * 1000)::bigint
);
create index if not exists idx_feed_posts_event on public.feed_posts(event_id, created_at desc);

create table if not exists public.feed_resonates (
  post_id uuid not null references public.feed_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(uid) on delete cascade,
  primary key (post_id, user_id)
);

-- 10. DIRECT MESSAGES & VERIFIED CONTACT PAYLOADS (1-on-1 Chat)
create table if not exists public.direct_messages (
  id uuid primary key default gen_random_uuid(),
  connection_id text not null references public.connections(id) on delete cascade,
  sender_uid uuid not null references public.profiles(uid) on delete cascade,
  text_body text,
  photo_url text,
  contact_payload jsonb,
  created_at bigint not null default (extract(epoch from now()) * 1000)::bigint
);
create index if not exists idx_dm_connection on public.direct_messages(connection_id, created_at);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) — Enforcing Collaborative vs. Strictly Private Data
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.connections enable row level security;
alter table public.private_notes enable row level security;
alter table public.focus_pins enable row level security;
alter table public.handshake_sessions enable row level security;
alter table public.reminders enable row level security;
alter table public.scanned_contacts enable row level security;
alter table public.events enable row level security;
alter table public.event_checkins enable row level security;
alter table public.event_leaderboard enable row level security;
alter table public.event_verified_cards enable row level security;
alter table public.event_scored_hashes enable row level security;
alter table public.feed_posts enable row level security;
alter table public.feed_resonates enable row level security;
alter table public.direct_messages enable row level security;

-- Profiles: authenticated users can view profiles; only owner can insert/update
create policy "profiles_select" on public.profiles for select to authenticated using (true);
create policy "profiles_insert" on public.profiles for insert to authenticated with check (auth.uid() = uid);
create policy "profiles_update" on public.profiles for update to authenticated using (auth.uid() = uid);

-- Connections (SHARED PLANE): strictly scoped to participant_a or participant_b
create policy "connections_select" on public.connections for select to authenticated
  using (auth.uid() = participant_a or auth.uid() = participant_b);
create policy "connections_insert" on public.connections for insert to authenticated
  with check (auth.uid() = participant_a or auth.uid() = participant_b);
create policy "connections_update" on public.connections for update to authenticated
  using (auth.uid() = participant_a or auth.uid() = participant_b);
create policy "connections_delete" on public.connections for delete to authenticated
  using (auth.uid() = participant_a or auth.uid() = participant_b);

-- Private Notes (STRICTLY PRIVATE): ONLY the owner can ever read or write
create policy "private_notes_all" on public.private_notes for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Focus Pins, Reminders, Scanned Contacts: strictly owner-only
create policy "focus_pins_all" on public.focus_pins for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "reminders_all" on public.reminders for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "scanned_contacts_all" on public.scanned_contacts for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Handshake Sessions: authenticated users can create/join/confirm
create policy "handshake_all" on public.handshake_sessions for all to authenticated
  using (true) with check (true);

-- Event Arena: public to authenticated users within event rooms; scored hashes owner-only
create policy "events_all" on public.events for all to authenticated using (true) with check (true);
create policy "event_checkins_all" on public.event_checkins for all to authenticated using (true) with check (true);
create policy "event_leaderboard_all" on public.event_leaderboard for all to authenticated using (true) with check (true);
create policy "event_verified_cards_all" on public.event_verified_cards for all to authenticated using (true) with check (true);
create policy "event_scored_hashes_all" on public.event_scored_hashes for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Orbit Feed (Attendee-Only Visibility & Time-Bound Event Day Posting Lock)
create policy "feed_posts_select" on public.feed_posts for select to authenticated
  using (
    exists (
      select 1 from public.event_checkins ec
      where ec.event_id = feed_posts.event_id
        and ec.uid = auth.uid()
    )
  );
create policy "feed_posts_insert" on public.feed_posts for insert to authenticated
  with check (
    auth.uid() = author_uid
    and exists (
      select 1 from public.event_checkins ec
      where ec.event_id = feed_posts.event_id
        and ec.uid = auth.uid()
    )
    and exists (
      select 1 from public.events e
      where e.id = feed_posts.event_id
        and now() <= (
          date_trunc('day', to_timestamp(greatest(e.starts_at, e.ends_at) / 1000.0))
          + interval '1 day'
          - interval '1 second'
        )
    )
  );
create policy "feed_posts_update" on public.feed_posts for update to authenticated
  using (
    exists (
      select 1 from public.event_checkins ec
      where ec.event_id = feed_posts.event_id
        and ec.uid = auth.uid()
    )
  );
create policy "feed_resonates_all" on public.feed_resonates for all to authenticated
  using (
    auth.uid() = user_id
    and exists (
      select 1
      from public.feed_posts fp
      join public.event_checkins ec on ec.event_id = fp.event_id
      where fp.id = feed_resonates.post_id
        and ec.uid = auth.uid()
    )
  )
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.feed_posts fp
      join public.event_checkins ec on ec.event_id = fp.event_id
      where fp.id = feed_resonates.post_id
        and ec.uid = auth.uid()
    )
  );

-- Direct Messages: ONLY the two participants of the connection can read/send
create policy "dm_select" on public.direct_messages for select to authenticated
  using (
    exists (
      select 1 from public.connections c
      where c.id = direct_messages.connection_id
        and (c.participant_a = auth.uid() or c.participant_b = auth.uid())
    )
  );
create policy "dm_insert" on public.direct_messages for insert to authenticated
  with check (
    auth.uid() = sender_uid
    and exists (
      select 1 from public.connections c
      where c.id = direct_messages.connection_id
        and (c.participant_a = auth.uid() or c.participant_b = auth.uid())
    )
  );

-- ============================================================================
-- STORAGE BUCKETS (Free Tier — No Credit Card Required)
-- ============================================================================

insert into storage.buckets (id, name, public)
values
  ('avatars', 'avatars', true),
  ('shared-photos', 'shared-photos', true),
  ('private-audio-memos', 'private-audio-memos', false)
on conflict (id) do nothing;

-- Storage Policies
create policy "avatars_public_read" on storage.objects for select using (bucket_id = 'avatars');
create policy "avatars_owner_write" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "shared_photos_read" on storage.objects for select to authenticated using (bucket_id = 'shared-photos');
create policy "shared_photos_write" on storage.objects for insert to authenticated with check (bucket_id = 'shared-photos');

create policy "private_audio_owner_all" on storage.objects for all to authenticated
  using (bucket_id = 'private-audio-memos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'private-audio-memos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ============================================================================
-- ENABLE SUPABASE REALTIME
-- ============================================================================
alter publication supabase_realtime add table public.connections;
alter publication supabase_realtime add table public.private_notes;
alter publication supabase_realtime add table public.handshake_sessions;
alter publication supabase_realtime add table public.event_checkins;
alter publication supabase_realtime add table public.event_leaderboard;
alter publication supabase_realtime add table public.event_verified_cards;
alter publication supabase_realtime add table public.feed_posts;
alter publication supabase_realtime add table public.direct_messages;
