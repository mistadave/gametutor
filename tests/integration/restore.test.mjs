// A backup brings the portal back, up to a member signing in again. Runs on a throwaway stack with its
// own project id and ports, made and removed here; the project's own database is never touched. The
// stack starts with the database from before reports and hidden games, to make a real backup of it.
//
//   node --test tests/integration/restore.test.mjs
//
// No check here may print a link, password or session: a failed assertion shows its values.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

import { createClient } from '@supabase/supabase-js';

import { stackEnv } from '../../scripts/stack.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const PROJECT = 'gametutor-restore-test';
const CONTAINER = `supabase_db_${PROJECT}`;
const UNUSED = 'studio,mailpit,realtime,storage-api,imgproxy,logflare,vector,postgres-meta,supavisor';
const MIGRATIONS = join(ROOT, 'supabase/migrations');
// Reports, hidden games and chat notifications: the first of these migrations and all after it.
const NEWER = readdirSync(MIGRATIONS).filter((name) => name >= '20261230100000');

let workdir;
let ours = false; // true once the copied project is certainly not the project's own
let env;
let owner;

const connect = (key) => createClient(env.url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const ok = ({ data, error }) => {
  assert.equal(error, null);
  return data;
};

function supabase(...args) {
  // The output of "start" holds the keys, so it is dropped.
  const run = spawnSync('npx', ['--no-install', 'supabase', ...args, '--workdir', workdir], {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  assert.equal(run.status, 0, `supabase ${args[0]} failed: ${run.stderr?.trim().split('\n').slice(-3).join(' ')}`);
}

/** Runs one of the real commands against the throwaway project. */
function npm(script, args = [], input = '') {
  const run = spawnSync('npm', ['run', '--silent', script, '--', ...args, '--workdir', workdir], {
    cwd: ROOT,
    encoding: 'utf8',
    input,
  });
  return { status: run.status, output: run.stdout + run.stderr };
}

function sql(text) {
  return execFileSync(
    'docker',
    ['exec', '-i', CONTAINER, 'psql', '-U', 'postgres', '-d', 'postgres', '-At', '-v', 'ON_ERROR_STOP=1'],
    { input: text, encoding: 'utf8' },
  ).trim();
}

/** Every row a restore is about. Accounts are compared by a checksum of the row, without the link tokens. */
const rows = () =>
  JSON.parse(
    sql(`select json_build_object(
      'users', (select json_agg(json_build_object('id', u.id,
        'row', md5((to_jsonb(u) - 'confirmation_token' - 'recovery_token')::text)) order by u.id) from auth.users u),
      'identities', (select json_agg(md5(i::text) order by i.id) from auth.identities i),
      'accounts', (select json_agg(a order by a.user_id) from private.accounts a),
      'profiles', (select json_agg(p order by p.id) from public.profiles p),
      'claims', (select json_agg(c order by c.key) from private.pseudonym_claims c),
      'games', (select json_agg(g order by g.id) from public.games g),
      'links', (select json_agg(l order by l.id) from private.links l),
      'votes', (select json_agg(v order by v.link_id, v.voter_id) from private.link_votes v),
      'proposals', (select json_agg(p order by p.game_id) from private.game_proposals p))`),
  );

/** The rows of the reports; the older database has no such table, so they are apart from rows(). */
const reports = () => JSON.parse(sql(`select coalesce(json_agg(r order by r.id), '[]') from private.link_reports r`));

/** How many chat notifications are stored. */
const events = () => Number(sql('select count(*) from private.admin_notifications'));

const sessions = () => Number(sql('select (select count(*) from auth.sessions) + (select count(*) from auth.refresh_tokens)'));

function newPerson() {
  const name = `t${randomBytes(6).toString('hex')}`;
  return { email: `${name}@example.com`, pseudonym: name, password: randomBytes(12).toString('hex') };
}

async function invite(email) {
  const data = ok(await owner.auth.admin.generateLink({ type: 'invite', email }));
  return { userId: data.user.id, tokenHash: data.properties.hashed_token };
}

/** The older database accepts version 2 of the guidelines, the one of this version accepts 3. */
async function newMember(guidelines = 3) {
  const person = newPerson();
  const { userId, tokenHash } = await invite(person.email);
  const client = connect(env.publishableKey);
  ok(await client.auth.verifyOtp({ token_hash: tokenHash, type: 'invite' }));
  ok(await client.auth.updateUser({ password: person.password }));
  ok(await client.rpc('join_portal', { p_pseudonym: person.pseudonym, p_guidelines_version: guidelines }));
  return { ...person, userId, client };
}

before(() => {
  workdir = mkdtempSync(join(tmpdir(), `${PROJECT}-`));
  for (const part of ['config.jsonc', 'migrations', 'functions']) {
    const from = join(ROOT, 'supabase', part);
    if (existsSync(from)) cpSync(from, join(workdir, 'supabase', part), { recursive: true });
  }
  const file = join(workdir, 'supabase/config.jsonc');
  const config = readFileSync(file, 'utf8')
    .replace(/("project_id":\s*)"[^"]*"/, `$1"${PROJECT}"`)
    .replace(/\b543(\d\d)\b/g, '563$1')
    .replace(/("inspector_port":\s*)\d+/, '$18084');
  assert.match(config, new RegExp(`"project_id": "${PROJECT}"`));
  assert.doesNotMatch(config, /\b543\d\d\b/);
  writeFileSync(file, config);
  ours = true;
  for (const name of NEWER) rmSync(join(workdir, 'supabase/migrations', name));

  supabase('start', '-x', UNUSED);
  env = stackEnv(workdir);
  assert.equal(env.databaseContainer, CONTAINER);
  assert.equal(new URL(env.url).port, '56321');
  owner = connect(env.secretKey);
});

after(() => {
  try {
    if (ours) supabase('stop', '--no-backup');
  } finally {
    if (workdir) rmSync(workdir, { recursive: true, force: true });
  }
});

/** The answer of add_link: "added", or "listed" or "removed" for an address the game has already. */
const addLink = async (person, url, tags = []) =>
  ok(await person.client.rpc('add_link', {
    p_slug: 'elden-ring',
    p_url: url,
    p_title: 'Test link',
    p_type: 'video',
    p_language: 'en',
    p_tags: tags,
  }))[0];

const LISTED = 'https://example.com/restore-test/listed';
const REMOVED = 'https://example.com/restore-test/removed';

let admin, member, suspended, later, openLink, openRecovery, backup, beforeProposals;
let remembered, rememberedReports, changed;

test('a portal with an admin, a member, a suspended member, tutorial links and open links is saved', async () => {
  admin = await newMember(2);
  ok(await owner.rpc('set_admin', { p_user: admin.userId }));
  member = await newMember(2);
  suspended = await newMember(2);
  sql(`update private.accounts set suspended_at = now(), suspension_reason = 'Test reason'
       where user_id = '${suspended.userId}'`);
  const listed = await addLink(member, LISTED, ['Boss', 'build']);
  ok(await admin.client.rpc('set_link_vote', { p_id: listed.link_id, p_voted: true }));
  const { link_id } = await addLink(member, REMOVED);
  ok(await admin.client.rpc('admin_remove_link', { p_id: link_id, p_reason: 'Test removal' }));
  openLink = await invite(newPerson().email);
  openRecovery = ok(await owner.auth.admin.generateLink({ type: 'recovery', email: member.email })).properties.hashed_token;
  // It is in the database now, so its absence from the file means something.
  assert.equal(sql(`select count(*) from auth.users where recovery_token = '${openRecovery}'`), '1');
  const earlier = npm('backup');
  assert.equal(earlier.status, 0, earlier.output);
  const backups = join(workdir, 'backups');
  const [firstDump] = readdirSync(backups);
  const earlyDump = join(workdir, 'before-proposals-source.sql');
  renameSync(join(backups, firstDump), earlyDump);

  // From here on the database is that of this version.
  for (const name of NEWER) cpSync(join(MIGRATIONS, name), join(workdir, 'supabase/migrations', name));
  supabase('migration', 'up');
  beforeProposals = rows();

  const propose = async (qid) => {
    const [proposal] = ok(await owner.rpc('submit_game_proposal', {
      p_actor: member.userId,
      p_qid: qid,
      p_name: `Backup proposal fixture ${qid}`,
      p_main_genre: 'other',
      p_extra_genres: [],
      p_platforms: [],
    }));
    assert.equal(proposal.submitted, true);
    return proposal.game_id;
  };
  ok(await admin.client.rpc('admin_review_game_proposal', {
    p_id: await propose('Q9926122901'), p_approve: false, p_reason: 'Restore this decision',
  }));
  await propose('Q9926122902');

  // The API reads the new functions a moment after the migrations.
  for (let i = 0; i < 100 && (await admin.client.rpc('admin_open_link_reports')).error; i++) await sleep(100);
  // One report of each state: open, dismissed, and settled by the removal of its link.
  const report = async (person, id) =>
    ok(await person.client.rpc('report_link', { p_link_id: id, p_reason: 'broken', p_note: 'Restore this report' }))[0];
  await report(member, listed.link_id);
  const { report_id } = await report(admin, listed.link_id);
  ok(await admin.client.rpc('admin_resolve_link_report', { p_report_id: report_id, p_action: 'dismiss' }));
  ok(await admin.client.rpc('admin_restore_link', { p_id: link_id }));
  await report(member, link_id);
  ok(await admin.client.rpc('admin_remove_link', { p_id: link_id, p_reason: 'Test removal' }));
  const game = sql("select id from public.games where slug = 'elden-ring'");
  ok(await admin.client.rpc('admin_set_game_hidden', { p_id: game, p_hidden: true }));
  // Notifications that wait, one of them held by a worker: neither belongs in a backup.
  const [claim] = ok(await owner.rpc('claim_admin_notifications', { p_limit: 1 }));
  assert.equal(events(), 5);

  remembered = rows();
  rememberedReports = reports();
  assert.equal(remembered.proposals.length, 2);
  assert.ok(remembered.proposals.some((p) => p.rejection_reason === 'Restore this decision'));
  assert.deepEqual(rememberedReports.map((r) => r.resolution).sort(), ['dismissed', null, 'removed']);
  assert.equal(remembered.games.find((g) => g.slug === 'elden-ring').is_hidden, true);
  assert.equal(remembered.votes.length, 1);
  assert.deepEqual(
    remembered.links.map((l) => [l.url, l.tags, l.removal_reason, l.url_key.length]).sort(),
    [[LISTED, ['boss', 'build'], null, 32], [REMOVED, [], 'Test removal', 32]],
  );

  const run = npm('backup');
  assert.equal(run.status, 0, run.output);
  const files = readdirSync(join(workdir, 'backups'));
  assert.equal(files.length, 1);
  backup = join(workdir, 'backups', files[0]);
  assert.equal(statSync(backup).mode & 0o777, 0o600);
  assert.equal(statSync(join(workdir, 'backups')).mode & 0o777, 0o700);
  // With the token of an open link the file would be a way into the running portal.
  const saved = readFileSync(backup, 'utf8');
  assert.ok(!saved.includes(openLink.tokenHash), 'the backup holds the token of an open invite link');
  assert.ok(!saved.includes(openRecovery), 'the backup holds the token of an open recovery link');
  assert.ok(!saved.includes('admin_notifications') && !saved.includes(claim.claim_id), 'the backup holds notifications');
});

test('a restore that is not confirmed, cut off or broken changes nothing', async () => {
  later = await newMember();
  ok(await member.client.rpc('change_pseudonym', { p_pseudonym: newPerson().pseudonym }));
  // A game with a link cannot be deleted.
  sql(`delete from public.games where id = (select id from public.games g
         where not exists (select 1 from private.links l where l.game_id = g.id) order by id limit 1);
       delete from private.links;
       update private.accounts set suspended_at = null, suspension_reason = null where user_id = '${suspended.userId}'`);
  changed = rows();
  assert.ok(sessions() > 0);

  // This also shows that the script aims at the throwaway stack, before it is ever allowed to write.
  const unconfirmed = npm('restore', [backup]);
  assert.equal(unconfirmed.status, 1);
  assert.match(unconfirmed.output, new RegExp(`database container ${CONTAINER}\\n`));
  assert.match(unconfirmed.output, /not confirmed/);

  const good = readFileSync(backup, 'utf8');
  const broken = [
    // Cut between two statements: the database would accept this.
    { name: 'cut.sql', text: good.slice(0, good.indexOf('\n-- Data for Name: accounts;')), says: /not a backup/ },
    // Complete, but with a line the database cannot read, after most of the data.
    { name: 'broken.sql', text: good.replace(/\nRESET ALL;\s*$/, '\nthis is not SQL;\nRESET ALL;\n'), says: /database refused/ },
  ];
  for (const { name, text, says } of broken) {
    assert.notEqual(text, good);
    writeFileSync(join(workdir, name), text);
    const run = npm('restore', [join(workdir, name)], 'restore\n');
    assert.equal(run.status, 1, name);
    assert.match(run.output, says, name);
    assert.deepEqual(rows(), changed, name);
  }
});

test('a database without the tables of this version is refused before anything changes', () => {
  // A backup of the version before the links: the database would take it, and only the count would fail.
  const older = join(workdir, 'older.sql');
  const text = readFileSync(backup, 'utf8').replace(/\n-- Data for Name: links; [\s\S]*?(?=\n--\n-- |\nRESET ALL;)/, '');
  assert.doesNotMatch(text, /"private"\."links"/);
  writeFileSync(older, text);

  sql('alter table private.links rename to links_away');
  try {
    const run = npm('restore', [older], 'restore\n');
    assert.equal(run.status, 1, run.output);
    assert.match(run.output, /apply the migrations first/);
    assert.doesNotMatch(run.output, /Type "restore"/);
  } finally {
    sql('alter table private.links_away rename to links');
  }
  assert.deepEqual(rows(), changed);
});

test('the good file brings back every row, no session and no waiting notification', async () => {
  assert.ok(events() > 0, 'no notification waits before the restore');
  const run = npm('restore', [backup], 'restore\n');
  assert.equal(run.status, 0, run.output);
  assert.match(run.output, /4 accounts, 17 games and 2 links\./);

  const restored = rows();
  assert.deepEqual(restored, remembered);
  assert.deepEqual(reports(), rememberedReports);
  assert.equal(restored.games.length, 17);
  // The restored reports and proposals are not announced again.
  assert.equal(events(), 0);
  assert.deepEqual(ok(await owner.rpc('claim_admin_notifications', { p_limit: 20 })), []);
  assert.ok(!restored.users.some(({ id }) => id === later.userId), 'the later member is still there');
  assert.equal(sessions(), 0);
});

test('everybody signs in with the old password, goes on with the links, and the open links are dead', async () => {
  for (const [person, expected] of [
    [admin, { is_admin: true, suspension_reason: null }],
    [member, { is_admin: false, suspension_reason: null }],
    [suspended, { is_admin: false, suspension_reason: 'Test reason' }],
  ]) {
    const client = connect(env.publishableKey);
    const { email, password, pseudonym } = person;
    const wrong = await client.auth.signInWithPassword({ email, password: `${password}x` });
    assert.equal(wrong.error?.code, 'invalid_credentials');
    ok(await client.auth.signInWithPassword({ email, password }));
    assert.deepEqual(ok(await client.rpc('my_account')), [{ joined: true, pseudonym, ...expected }]);
    person.client = client;
  }

  // The hidden game is still hidden, the admin has its links and the queue, and showing it brings all back.
  const visitor = connect(env.publishableKey);
  const publicly = async () => [
    ok(await visitor.from('games').select('slug').eq('slug', 'elden-ring')).length,
    ok(await visitor.rpc('game_links', { p_slug: 'elden-ring' })).map((l) => [l.url, Number(l.upvotes)]),
  ];
  assert.deepEqual(await publicly(), [0, []]);
  const [hidden] = ok(await admin.client.rpc('admin_hidden_games'));
  assert.equal(hidden.slug, 'elden-ring');
  assert.equal(ok(await admin.client.rpc('admin_hidden_game_links', { p_slug: 'elden-ring' })).length, 2);
  assert.deepEqual(ok(await admin.client.rpc('admin_open_link_reports')).map((r) => r.note), ['Restore this report']);
  assert.equal(ok(await admin.client.rpc('admin_pending_game_proposals')).length, 1);
  ok(await admin.client.rpc('admin_set_game_hidden', { p_id: hidden.id, p_hidden: false }));
  assert.deepEqual(await publicly(), [1, [[LISTED, 1]]]);

  assert.equal((await addLink(member, 'https://example.com/restore-test/later')).outcome, 'added');
  assert.equal((await addLink(member, LISTED)).outcome, 'listed');
  assert.equal((await addLink(member, REMOVED)).outcome, 'removed');

  for (const [tokenHash, type] of [[openLink.tokenHash, 'invite'], [openRecovery, 'recovery']]) {
    const used = await connect(env.publishableKey).auth.verifyOtp({ token_hash: tokenHash, type });
    assert.equal(used.error?.code, 'otp_expired', type);
  }
});

test('a backup from before voting restores links without votes', () => {
  const older = join(workdir, 'before-voting.sql');
  const text = readFileSync(backup, 'utf8').replace(
    /\n-- Data for Name: link_votes; [\s\S]*?(?=\n--\n-- |\nRESET ALL;)/,
    '',
  );
  assert.doesNotMatch(text, /"private"\."link_votes"/);
  writeFileSync(older, text);
  const run = npm('restore', [older], 'restore\n');
  assert.equal(run.status, 0, run.output);
  const restored = rows();
  assert.deepEqual(restored.links, remembered.links);
  assert.equal(restored.votes, null);
});

test('a backup from before proposals, reports and hidden games restores a public catalogue without them', () => {
  const older = join(workdir, 'before-proposals.sql');
  const source = readFileSync(join(workdir, 'before-proposals-source.sql'), 'utf8');
  assert.doesNotMatch(source, /is_hidden|link_reports/);
  const text = source.replace(
    /\n-- Data for Name: game_proposals; [\s\S]*?(?=\n--\n-- |\nRESET ALL;)/,
    '',
  );
  assert.doesNotMatch(text, /Data for Name: game_proposals;/);
  writeFileSync(older, text);
  const run = npm('restore', [older], 'restore\n');
  assert.equal(run.status, 0, run.output);
  const restored = rows();
  assert.deepEqual(restored.games, beforeProposals.games);
  assert.deepEqual(restored.links, beforeProposals.links);
  assert.deepEqual(restored.votes, beforeProposals.votes);
  assert.equal(restored.proposals, null);
  assert.ok(restored.games.every((g) => g.is_hidden === false));
  assert.deepEqual(reports(), []);
  assert.equal(events(), 0);
});
