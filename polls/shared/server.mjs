import Ballot from '__BALLOT_TYPE__' with { type: 'https://pagelove.org/Schema' };

const config = __POLL_CONFIG__;
const ledger = config.mount + '_private/ballots.html';
const choices = ['pizza', 'tacos'];
const voteId = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
// A plain HTML append must never store the choice or private link.
const command = '<span></span>';

function reply(status, body) {
  throw {
    schema_url: 'https://pagelove.org/HTTPResponse', status, body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff' }
  };
}

function header(request, name) {
  return Object.entries(request.headers ?? {}).find(([key]) => key.toLowerCase() === name)?.[1];
}

async function validPrivateLink(request) {
  if (request.method !== 'POST' || header(request, 'origin') !== config.origin ||
      header(request, 'range') !== 'selector=#command' ||
      header(request, 'content-type')?.split(';')[0] !== 'text/html') return false;
  const key = header(request, 'x-poll-key');
  if (request.rawBody !== command || typeof key !== 'string' || !/^[a-f0-9]{64}$/.test(key)) return false;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
  const hex = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  let difference = 0;
  for (let i = 0; i < hex.length; i++) difference |= hex.charCodeAt(i) ^ config.adminKeyHash.charCodeAt(i);
  return difference === 0;
}

function results() {
  const ballots = new Map();
  for (const { id, choice, receivedAt } of Ballot.search({}, { from: ledger })) {
    if (ballots.has(id) || !choices.includes(choice)) continue;
    ballots.set(id, { choice, receivedAt });
  }
  const counts = { pizza: 0, tacos: 0 };
  for (const ballot of ballots.values()) counts[ballot.choice]++;
  const history = Array.from(ballots.values()).sort((a, b) => a.receivedAt.localeCompare(b.receivedAt));
  return { counts, ...(config.closesAt === null ? {} : { history }) };
}

export default async function ({ request }) {
  const { opensAt, closesAt } = config;
  const open = now => closesAt === null || (now >= opensAt && now < closesAt);
  const acceptsRead = request.method === 'GET' || request.method === 'HEAD';

  if (request.path === config.mount + 'results.html') {
    const allowed = await validPrivateLink(request);
    if (!allowed) reply(403, { message: 'Private poll results.' });
    reply(200, { ...results(), now: Date.now(), opensAt, closesAt, open: open(Date.now()) });
  }
  if (request.path !== config.mount + 'vote.html') reply(404, { message: 'Not found.' });
  if (acceptsRead) {
    const now = Date.now();
    reply(200, { open: open(now), opensAt, closesAt, now });
  }
  if (request.method !== 'POST' || header(request, 'origin') !== config.origin ||
      header(request, 'range') !== 'selector=#command' ||
      header(request, 'content-type')?.split(';')[0] !== 'text/html') {
    reply(400, { message: 'Use the poll page to vote.' });
  }

  const id = header(request, 'x-poll-id');
  const choice = header(request, 'x-poll-choice');
  if (request.rawBody !== command || typeof id !== 'string' || !voteId.test(id) || !choices.includes(choice)) {
    reply(400, { message: 'Choose pizza or tacos.' });
  }
  if (opensAt !== null && Date.now() < opensAt) reply(409, { message: 'Voting has not started.' });
  if (!open(Date.now())) reply(410, { message: 'This poll is closed.' });
  const existing = Ballot.search({ id }, { from: ledger })[0];
  if (existing) {
    if (existing.choice !== choice) reply(409, { message: 'Start a new vote.' });
    reply(200, { accepted: true });
  }
  const now = Date.now();
  if (!open(now)) reply(410, { message: 'This poll is closed.' });

  // Record the server's reception time and expose neither raw ballots nor counts to guests.
  Pagelove.POST(new Ballot({ id, choice, receivedAt: new Date(now).toISOString() }),
    ledger, '#ballots', 'append');
  reply(201, { accepted: true });
}
