const votesUrl = new URL('./votes.html', location.href);
const form = document.querySelector('form');
const buttons = Array.from(form.querySelectorAll('button'));
const feedback = document.querySelector('#feedback');
const choices = ['pizza', 'tacos'];
const settledVotes = new Set();
let sending = false;
let ready = false;
let refreshing;
let queuedRefresh = false;
let retryVote;
let live = false;

function controls() {
  for (const button of buttons) button.disabled = sending || !ready;
}

function render(markup) {
  const doc = new DOMParser().parseFromString(markup, 'text/html');
  if (!doc.querySelector('#ballots')) throw Error('Missing ballot list');
  const counts = { pizza: 0, tacos: 0 };
  settledVotes.clear();
  for (const ballot of doc.querySelectorAll('#ballots > li[data-vote][data-choice]')) {
    const { vote, choice } = ballot.dataset;
    if (!choices.includes(choice) || settledVotes.has(vote)) continue;
    settledVotes.add(vote);
    counts[choice]++;
  }
  const total = counts.pizza + counts.tacos;
  for (const choice of choices) {
    document.getElementById(choice).textContent = counts[choice];
    document.getElementById(choice + '-meter').value = total ? 100 * counts[choice] / total : 0;
  }
  document.querySelector('#total').textContent = total === 1 ? '1 vote' : total + ' votes';
  ready = true;
  controls();
}

function refresh() {
  if (refreshing) {
    queuedRefresh = true;
    return refreshing;
  }
  refreshing = (async () => {
    do {
      queuedRefresh = false;
      try {
        const response = await fetch(votesUrl, { cache: 'no-store' });
        if (!response.ok) throw Error('Results unavailable');
        render(await response.text());
      } catch {
        if (!ready) document.querySelector('#total').textContent = 'Waiting to connect to the poll…';
      }
    } while (queuedRefresh);
  })().finally(() => { refreshing = undefined; });
  return refreshing;
}

const stream = new EventSource(votesUrl);
stream.addEventListener('open', () => { live = true; void refresh(); });
stream.addEventListener('mutation', () => { void refresh(); });
stream.addEventListener('reset', () => { void refresh(); });
stream.addEventListener('error', () => { live = false; void refresh(); });
setInterval(() => { if (!document.hidden && !live) void refresh(); }, 2000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) void refresh(); });
void refresh();

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const choice = event.submitter?.value;
  if (sending || !ready || !choices.includes(choice)) return;
  sending = true;
  controls();
  feedback.textContent = 'Sending your vote…';
  const vote = retryVote?.choice === choice ? retryVote : { choice, id: crypto.randomUUID() };
  try {
    const response = await fetch(votesUrl, {
      method: 'POST', headers: { 'Content-Type': 'text/html', Range: 'selector=#ballots' },
      body: '<li data-vote="' + vote.id + '" data-choice="' + choice + '">' + choice + '</li>'
    });
    if (!response.ok) throw Error('Vote unavailable');
    retryVote = undefined;
    feedback.textContent = 'Your vote is in.';
  } catch {
    await refresh();
    retryVote = settledVotes.has(vote.id) ? undefined : vote;
    feedback.textContent = retryVote ? 'Couldn’t confirm your vote. Choose the same option to try again.' : 'Your vote is in.';
  } finally {
    sending = false;
    controls();
    void refresh();
  }
});
