import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';

const origin = 'https://sample.onpagelove.com';
const builder = fileURLToPath(new URL('./build.mjs', import.meta.url));
const headers = { origin, range: 'selector=#command', 'content-type': 'text/html' };
function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'poll-test-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  return {
    build: (...args) => spawnSync(process.execPath, [builder, ...args], { cwd, encoding: 'utf8' }),
    read: path => readFileSync(join(cwd, 'build', path), 'utf8')
  };
}

test('Live build sets the origin, starts empty and refuses overwrites', t => {
  const { build, read } = fixture(t);
  assert.notEqual(build('1', 'https://example.org').status, 0);
  const result = build('1', origin);
  assert.equal(result.status, 0, result.stderr);
  const dir = '01-live-results/site/community-polls/live/';
  assert.ok(read(dir + 'policy.html').includes(origin));
  assert.match(read(dir + 'votes.html'), /id="ballots"><\/ul>/);
  assert.notEqual(build('1', origin).status, 0);
});

for (const [number, name] of [['2', 'private-results'], ['3', 'timed-results']]) {
  test(name + ' keeps the key local and enforces voting rules', async t => {
    const { build, read } = fixture(t);
    const timed = number === '3';
    const start = Date.UTC(new Date().getUTCFullYear() + 1, 4, 15, 14, 30);
    const date = new Date(start).toISOString().slice(0, 16) + 'Z';
    if (timed) assert.notEqual(build(number, origin, '10:30').status, 0);
    const result = build(number, origin, ...(timed ? [date] : []));
    assert.equal(result.status, 0, result.stderr);
    const folder = '0' + number + '-' + name + '/';
    const url = new URL(read(folder + 'KEEP-PRIVATE.txt').trim());
    const mount = '/community-polls/' + name + '/';
    assert.equal(url.pathname, mount + 'admin.html');
    const key = url.hash.slice(1);
    assert.ok(/^[a-f0-9]{64}$/.test(key));
    const site = folder + 'site' + mount;
    for (const file of ['index.html', 'admin.html', 'guest.js', 'admin.js', 'poll.css',
      'vote.html', 'results.html', 'policy.html', '_private/ballots.html']) {
      assert.ok(!read(site + file).includes(key), file);
    }
    assert.ok(!result.stdout.includes(key));
    const policy = read(site + 'policy.html');
    assert.ok(policy.includes(mount + '_private/**'));
    // Run the generated trigger with in-memory substitutes for Pagelove storage and time.
    const source = policy.split('<script itemprop="source" type="module">')[1].split('</script>')[0];
    const rows = [];
    class Ballot {
      constructor(data) { Object.assign(this, data); }
      static search(filter) { return rows.filter(row => !filter.id || row.id === filter.id); }
    }
    let now = start - 1;
    const handler = new Function('Ballot', 'Pagelove', 'Date',
      source.slice(source.indexOf('const config')).replace('export default', 'return'))(
        Ballot, { POST: row => rows.push(row) }, class extends Date { static now() { return now; } });
    async function request(file, fields) {
      try {
        await handler({ request: { path: mount + file, method: fields ? 'POST' : 'GET',
          rawBody: fields ? '<span></span>' : '', headers: { ...headers, ...fields } } });
      } catch (response) {
        if (!response.status) throw response;
        return { status: response.status, data: JSON.parse(response.body) };
      }
      assert.fail('Missing server response');
    }
    const vote = choice => ({ 'x-poll-id': randomUUID(), 'x-poll-choice': choice });
    const totals = () => request('results.html', { 'x-poll-key': key });
    assert.equal((await request('results.html')).status, 403);
    assert.equal((await request('results.html', { 'x-poll-key': '0'.repeat(64) })).status, 403);
    if (timed) assert.equal((await request('vote.html', vote('pizza'))).status, 409);
    now = start;
    const ballot = vote('pizza');
    assert.equal((await request('vote.html', vote('other'))).status, 400);
    assert.deepEqual(await request('vote.html', ballot), { status: 201, data: { accepted: true } });
    assert.equal((await request('vote.html', ballot)).status, 200);
    assert.equal((await request('vote.html')).data.counts, undefined);
    now += 3599999;
    assert.equal((await request('vote.html', vote('tacos'))).status, 201);
    const before = (await totals()).data;
    assert.deepEqual(before.counts, { pizza: 1, tacos: 1 });
    now++;
    if (timed) {
      assert.equal((await request('vote.html', vote('pizza'))).status, 410);
      const after = (await totals()).data;
      assert.equal(after.open, false);
      assert.deepEqual(after.history, before.history);
      assert.equal(after.history.length, 2);
      assert.equal(Date.parse(after.history[0].receivedAt), start);
    } else {
      assert.equal(before.history, undefined);
      assert.equal((await totals()).data.open, true);
    }
  });
}

test('An isolated folder changes both routes and policy without changing the site origin', t => {
  const { build, read } = fixture(t);
  assert.notEqual(build('1', origin, '--folder=../old').status, 0);
  assert.notEqual(build('3', origin, '2099-02-30T10:30Z').status, 0);
  for (const [n, name] of [['1', 'live'], ['2', 'private-results'], ['3', 'timed-results']]) {
    const r = build(n, origin, '--folder=friday-lunch');
    assert.equal(r.status, 0, r.stderr);
    const folder = '0' + n + '-' + (n === '1' ? 'live-results' : name);
    const path = '/friday-lunch/' + name + '/';
    const policy = read(folder + '/site' + path + 'policy.html');
    assert.ok(policy.includes(origin) && policy.includes(path));
    assert.ok(!policy.includes('/community-polls/'));
    if (n !== '1') assert.ok(read(folder + '/KEEP-PRIVATE.txt').startsWith(origin + path));
  }
});

test('Each walkthrough prompt builds its stated default path', t => {
  const { build, read } = fixture(t);
  const folders = ['01-live-results', '02-private-results', '03-timed-results'];
  const when = (new Date().getUTCFullYear() + 1) + '-05-15T10:30-04:00';
  for (const [i, folder] of folders.entries()) {
    const prompt = readFileSync(new URL('./' + folder + '/prompt.txt', import.meta.url), 'utf8');
    const command = prompt.match(/node polls\/build\.mjs ([123]) SITE_URL( START)?/);
    assert.ok(command);
    assert.equal(command[1], String(i + 1));
    const result = build(command[1], origin, ...(command[2] ? [when] : []));
    assert.equal(result.status, 0, result.stderr);
    const route = prompt.match(/\/community-polls\/[a-z-]+\/index\.html/)[0];
    assert.ok(result.stdout.includes(origin + route));
    const dir = folder + '/site' + route.slice(0, -10);
    assert.ok(read(dir + 'index.html').includes('Pizza or tacos?'));
    if (i === 0) continue;
    const policy = read(dir + 'policy.html');
    const admin = read(dir + 'admin.js');
    const guest = read(dir + 'guest.js');
    assert.ok(admin.includes('X-Poll-Key') && guest.includes('X-Poll-Choice'));
    for (const script of [admin, guest]) {
      assert.ok(script.includes("body: '<span></span>'"));
    }
    if (i === 2) {
      assert.ok(policy.includes('"opensAt":' + Date.parse(when)));
      assert.ok(policy.includes('"closesAt":' + Date.parse(when.replace('10:30', '11:30'))));
    }
  }
});
