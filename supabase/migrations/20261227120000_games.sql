-- The game catalogue: table, access rule and the 15 starting games.
-- The browser talks to the Data API directly, so these grants and the policy are the security boundary.

alter default privileges for role postgres revoke execute on functions from public;

create type public.genre as enum (
  'action', 'adventure', 'mmo', 'moba', 'platformer', 'puzzle', 'racing',
  'rpg', 'sandbox', 'shooter', 'simulation', 'sports', 'strategy', 'other'
);
create type public.platform as enum ('pc', 'playstation', 'xbox', 'nintendo', 'mobile');
create type public.game_status as enum ('proposed', 'approved', 'rejected');

create table public.games (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique
               check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  -- btrim removes spaces only, the pattern also refuses a name of tabs or line breaks.
  name         text not null check (char_length(btrim(name)) between 1 and 200 and name ~ '\S'),
  main_genre   public.genre not null default 'other',
  extra_genres public.genre[] not null default '{}',
  platforms    public.platform[] not null default '{}',
  provider     text not null check (provider ~ '^[a-z][a-z0-9_]{0,31}$'),
  provider_id  text not null check (char_length(provider_id) between 1 and 100),
  status       public.game_status not null default 'proposed',
  created_at   timestamptz not null default now(),
  unique (provider, provider_id),
  constraint games_wikidata_id check (provider <> 'wikidata' or provider_id ~ '^Q[1-9][0-9]*$'),
  constraint games_main_not_extra check (not (main_genre = any (extra_genres))),
  -- "not null" above covers the array only, and a NULL element would pass the check before this one.
  constraint games_no_null_elements check (
    array_position(extra_genres, null) is null and array_position(platforms, null) is null
  )
);

alter table public.games enable row level security;
revoke all on table public.games from anon, authenticated;
grant select on table public.games to anon, authenticated;

create policy "Anyone can read approved games"
  on public.games for select to anon, authenticated
  using (status = 'approved');

-- The starting games are production data, so they are part of the migration and not of a seed file.
insert into public.games (slug, name, main_genre, extra_genres, platforms, provider, provider_id, status)
values
  ('call-of-duty-warzone', 'Call of Duty: Warzone', 'shooter', '{}',
   '{pc,playstation,xbox}', 'wikidata', 'Q87416343', 'approved'),
  ('counter-strike-2', 'Counter-Strike 2', 'shooter', '{}',
   '{pc}', 'wikidata', 'Q111165107', 'approved'),
  ('fortnite', 'Fortnite', 'shooter', '{sandbox}',
   '{pc,playstation,xbox,nintendo,mobile}', 'wikidata', 'Q349375', 'approved'),
  ('world-of-warcraft', 'World of Warcraft', 'mmo', '{rpg}',
   '{pc}', 'wikidata', 'Q131007', 'approved'),
  ('elden-ring', 'Elden Ring', 'rpg', '{action}',
   '{pc,playstation,xbox,nintendo}', 'wikidata', 'Q64826862', 'approved'),
  ('baldurs-gate-3', 'Baldur''s Gate 3', 'rpg', '{strategy}',
   '{pc,playstation,xbox}', 'wikidata', 'Q64441774', 'approved'),
  ('civilization-vi', 'Civilization VI', 'strategy', '{}',
   '{pc,playstation,xbox,nintendo,mobile}', 'wikidata', 'Q24050047', 'approved'),
  ('age-of-empires-iv', 'Age of Empires IV', 'strategy', '{}',
   '{pc,playstation,xbox}', 'wikidata', 'Q55154676', 'approved'),
  ('league-of-legends', 'League of Legends', 'moba', '{}',
   '{pc}', 'wikidata', 'Q223341', 'approved'),
  ('minecraft', 'Minecraft', 'sandbox', '{adventure}',
   '{pc,playstation,xbox,nintendo,mobile}', 'wikidata', 'Q49740', 'approved'),
  ('stardew-valley', 'Stardew Valley', 'simulation', '{rpg}',
   '{pc,playstation,xbox,nintendo,mobile}', 'wikidata', 'Q23013817', 'approved'),
  ('factorio', 'Factorio', 'simulation', '{strategy}',
   '{pc,nintendo}', 'wikidata', 'Q16972008', 'approved'),
  ('the-legend-of-zelda-breath-of-the-wild', 'The Legend of Zelda: Breath of the Wild', 'adventure', '{action,rpg}',
   '{nintendo}', 'wikidata', 'Q17185964', 'approved'),
  ('hollow-knight', 'Hollow Knight', 'platformer', '{action,adventure}',
   '{pc,playstation,xbox,nintendo}', 'wikidata', 'Q29300592', 'approved'),
  ('rocket-league', 'Rocket League', 'sports', '{racing}',
   '{pc,playstation,xbox,nintendo}', 'wikidata', 'Q20031743', 'approved');
