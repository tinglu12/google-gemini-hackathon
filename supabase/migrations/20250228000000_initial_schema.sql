-- Taste profiles: one per user, stores aggregated preferences from favorites
create table public.taste_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null unique,
  genres text[] default '{}',
  moods text[] default '{}',
  instruments text[] default '{}',
  tags text[] default '{}',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Favorites: tracks the user has liked (from Jamendo/Freesound)
create table public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  track_id text not null,
  source text not null check (source in ('jamendo', 'freesound')),
  name text not null,
  artist text,
  duration int not null default 0,
  genres jsonb default '[]',
  moods jsonb default '[]',
  instruments jsonb default '[]',
  tags jsonb default '[]',
  preview_url text,
  created_at timestamptz default now(),
  unique (user_id, track_id)
);

-- Node flows: saved node editor layouts
create table public.node_flows (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text,
  nodes jsonb not null default '[]',
  edges jsonb not null default '[]',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- RLS: users can only access their own data
alter table public.taste_profiles enable row level security;
alter table public.favorites enable row level security;
alter table public.node_flows enable row level security;

create policy "Users can manage own taste profile"
  on public.taste_profiles for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can manage own favorites"
  on public.favorites for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can manage own node flows"
  on public.node_flows for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Index for lookups
create index favorites_user_id on public.favorites(user_id);
create index node_flows_user_id on public.node_flows(user_id);
