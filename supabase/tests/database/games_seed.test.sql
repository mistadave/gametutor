-- The 15 starting games as the user approved them (D-21 to D-23, table "Seed Data" of the
-- phase research). Written from that table, not copied from the migration.
-- A difference is reported row by row, with the slug.
begin;
create extension if not exists pgtap with schema extensions;
select plan(1);

select results_eq(
  $$select slug, provider_id, main_genre::text, extra_genres::text[], platforms::text[]
    from public.games
    where provider = 'wikidata' and status = 'approved'
    order by slug collate "C"$$,
  $$select * from (values
      ('age-of-empires-iv', 'Q55154676', 'strategy',
       '{}'::text[], '{pc,playstation,xbox}'::text[]),
      ('baldurs-gate-3', 'Q64441774', 'rpg',
       '{strategy}', '{pc,playstation,xbox}'),
      ('call-of-duty-warzone', 'Q87416343', 'shooter',
       '{}', '{pc,playstation,xbox}'),
      ('civilization-vi', 'Q24050047', 'strategy',
       '{}', '{pc,playstation,xbox,nintendo,mobile}'),
      ('counter-strike-2', 'Q111165107', 'shooter',
       '{}', '{pc}'),
      ('elden-ring', 'Q64826862', 'rpg',
       '{action}', '{pc,playstation,xbox,nintendo}'),
      ('factorio', 'Q16972008', 'simulation',
       '{strategy}', '{pc,nintendo}'),
      ('fortnite', 'Q349375', 'shooter',
       '{sandbox}', '{pc,playstation,xbox,nintendo,mobile}'),
      ('hollow-knight', 'Q29300592', 'platformer',
       '{action,adventure}', '{pc,playstation,xbox,nintendo}'),
      ('league-of-legends', 'Q223341', 'moba',
       '{}', '{pc}'),
      ('minecraft', 'Q49740', 'sandbox',
       '{adventure}', '{pc,playstation,xbox,nintendo,mobile}'),
      ('rocket-league', 'Q20031743', 'sports',
       '{racing}', '{pc,playstation,xbox,nintendo}'),
      ('stardew-valley', 'Q23013817', 'simulation',
       '{rpg}', '{pc,playstation,xbox,nintendo,mobile}'),
      ('the-legend-of-zelda-breath-of-the-wild', 'Q17185964', 'adventure',
       '{action,rpg}', '{nintendo}'),
      ('world-of-warcraft', 'Q131007', 'mmo',
       '{rpg}', '{pc}')
    ) as approved (slug, provider_id, main_genre, extra_genres, platforms)
    order by slug collate "C"$$,
  'the 15 starting games have the approved source, genres and platforms'
);

select * from finish();
rollback;
