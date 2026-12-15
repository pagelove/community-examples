import { randomBytes, createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const args = process.argv.slice(2);
const folder = args.at(-1)?.startsWith('--folder=') ? args.pop().slice(9) : 'community-polls';
if (!/^[a-z][a-z0-9-]{0,47}$/.test(folder) || args.length > 3) {
  throw Error('Use --folder=example as the last argument. Choose a simple lowercase folder name.');
}
const [number, origin, start] = args;
const folders = { '1': '01-live-results', '2': '02-private-results', '3': '03-timed-results' };
if (!Object.hasOwn(folders, number) || !/^https:\/\/[a-z0-9][a-z0-9-]*\.onpagelove\.com$/.test(origin ?? '')) {
  throw Error('Use node polls/build.mjs 1 https://your-site.onpagelove.com (no trailing slash).');
}
const read = path => readFile(new URL(path, import.meta.url), 'utf8');
const source = './' + folders[number] + '/';
const options = number === '1' ? { mount: '/community-polls/live/' }
  : JSON.parse(await read(source + 'variant.json'));
const key = number === '1' ? null : randomBytes(32).toString('hex');
const adminKeyHash = key ? createHash('sha256').update(key).digest('hex') : null;
// Reject dates that JavaScript would silently roll into the next month.
if (start && /^\d{4}-\d\d-\d\dT/.test(start)) {
  const day = start.slice(0, 10);
  const midnight = new Date(day + 'T00:00Z');
  if (!Number.isFinite(+midnight) || midnight.toISOString().slice(0, 10) !== day || start.slice(11, 13) === '24') {
    throw Error('Choose a valid calendar date and a time between 00:00 and 23:59.');
  }
}
const opensAt = options.timed ? (start ? Date.parse(start) : Date.now()) : null;
const closesAt = options.timed ? opensAt + 3600000 : null;
if (start && (!options.timed || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(?:Z|[+-]\d\d:\d\d)$/.test(start)
  || !Number.isFinite(opensAt) || closesAt <= Date.now())) {
  throw Error('For Poll 3 use a start such as YYYY-MM-DDT10:30-04:00 with the correct UTC offset and an unexpired window.');
}

if (!/^\/community-polls\/[a-z-]+\/$/.test(options.mount)) throw Error('Invalid poll folder.');
options.mount = options.mount.replace('/community-polls/', '/' + folder + '/');
const output = resolve('build', folders[number]);
await mkdir(resolve('build'), { recursive: true });
await mkdir(output); // Never overwrite an existing private link or ballot file.
const site = resolve(output, 'site');
const write = async (name, text) => {
  const path = resolve(site, '.' + options.mount + name);
  await mkdir(resolve(path, '..'), { recursive: true });
  await writeFile(path, text, { flag: 'wx' });
};

if (number === '1') {
  for (const name of ['index.html', 'votes.html', 'policy.html', 'poll.css', 'poll.js']) {
    const text = await read(source + name);
    await write(name, text.replace('__SITE_ORIGIN__', origin).replaceAll('/community-polls/live/', options.mount));
  }
} else {
  await buildPrivate();
  await writeFile(resolve(output, 'KEEP-PRIVATE.txt'), origin + options.mount + 'admin.html#' + key + '\n',
    { flag: 'wx', mode: 0o600 });
  console.log('Keep KEEP-PRIVATE.txt offline. Anyone with the link can read the results.');
}
if (closesAt) console.log('Closes:', new Date(closesAt).toISOString());
console.log('Upload only the contents of', site);
console.log('After upload, open', origin + options.mount + 'index.html');

async function buildPrivate() {
  const config = { mount: options.mount, origin, adminKeyHash, opensAt, closesAt };
  const ballotType = 'https://pagelove.com/ns' + options.mount + 'Ballot';
  const runtime = (await read('./shared/server.mjs'))
    .replace('__BALLOT_TYPE__', ballotType)
    .replace('__POLL_CONFIG__', () => JSON.stringify(config).replace(/</g, '\\u003c'));
  if (/<\/script/i.test(runtime)) throw Error('Invalid module markup');

  const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const meta = (prop, value) => '<meta itemprop="' + prop + '" content="' + escape(value) + '">';
  const item = (type, body, prop = '') => '<div' + (prop ? ' itemprop="' + prop + '"' : '') +
    ' itemscope itemtype="https://pagelove.org/' + type + '">' + body + '</div>';
  const path = suffix => options.mount + suffix;
  function rule(resources, methods, action, selector) {
    return item('AuthorizationRule', meta('actor', '*') +
      resources.map(value => meta('resource', value)).join('') + methods.map(value => meta('method', value)).join('') +
      meta('action', action) + (selector ? meta('selector', selector) : ''));
  }
  const allowRead = rule([options.mount, ...['index.html', 'poll.css', 'guest.js', 'admin.html', 'admin.js', 'vote.html', 'results.html'].map(path)], ['GET'], 'Allow');
  const allowCommand = rule([path('vote.html')], ['POST'], 'Allow');
  const allowPrivateRead = rule([path('results.html')], ['POST'], 'Allow');
  const denyPrivate = rule(['policy.html', '_private/', '_private/**'].map(path), ['*'], 'Deny');
  const property = name => item('Property', meta('name', name) + meta('type', 'https://schema.host/Text') +
    meta('cardinality', '1..1'), 'property');
  const shape = item('Schema', meta('type', ballotType) + ['id', 'choice', 'receivedAt'].map(property).join(''));
  const action = item('JavaScript/Module', '<script itemprop="source" type="module">' + runtime + '</script>', 'action');
  const receive = item('Trigger', meta('resource', path('vote.html')) + meta('method', 'GET') + meta('method', 'POST') + action);
  const ownerRead = item('Trigger', meta('resource', path('results.html')) + meta('method', 'GET') +
    meta('method', 'POST') + action);

  function page(title, body, script = '') {
    return '<!DOCTYPE html><html lang="en" data-design="midnight" data-theme="dark"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">' +
      '<meta name="referrer" content="no-referrer">' +
      '<title>' + escape(title) + '</title>' + (script ? '<link rel="stylesheet" href="./poll.css">' +
      '<script src="./' + script + '" defer></script>' : '') + '</head><body>' + body + '</body></html>\n';
  }

  const guest = '<main><p class="eyebrow">Pagelove community · Poll ' + (options.timed ? '3' : '2') +
    '</p><h1>Pizza or tacos?</h1><p class="intro">' + escape(options.intro) + '</p><p id="poll-state" role="status">Checking poll status…</p>' +
    '<form aria-label="Cast a vote"><button type="submit" name="choice" value="pizza" disabled>Vote for pizza</button>' +
    '<button type="submit" name="choice" value="tacos" disabled>Vote for tacos</button></form><p id="feedback" role="status"></p></main>';
  const report = options.timed
    ? '<h2>Votes by hour · Local time</h2><div id="chart"></div><h2>Vote history</h2><ol id="history"></ol>' : '';
  const admin = '<main><p class="eyebrow">Poll owner</p><h1>Poll results</h1><p id="feedback" role="status">Loading…</p>' +
    '<p id="private-link-mode">Keep your link private. Anyone with it can see the results.</p>' +
    '<div id="owner-results" hidden><section aria-label="Vote totals"><dl><dt>Pizza</dt><dd id="pizza"></dd>' +
    '<dt>Tacos</dt><dd id="tacos"></dd></dl></section>' + report + '</div></main>';
  const css = await read('./01-live-results/poll.css') + await read('./shared/results.css');
  const files = {
    'index.html': page(options.title, guest, 'guest.js'),
    'admin.html': page(options.title + ' · Owner', admin, 'admin.js'),
    'guest.js': await read('./shared/guest.js'),
    'admin.js': await read('./shared/admin.js'),
    'poll.css': css,
    'vote.html': page('Vote command', '<main id="command"></main>'),
    'results.html': page('Results command', '<main id="command"></main>'),
    'policy.html': page('Poll policy', denyPrivate + allowRead + allowCommand + allowPrivateRead + shape + receive + ownerRead),
    '_private/ballots.html': page('Private ballot record', '<main><ul id="ballots"></ul></main>')
  };
  for (const [name, content] of Object.entries(files)) await write(name, content);
}
