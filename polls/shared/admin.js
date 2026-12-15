const message = document.querySelector('#feedback');
const panel = document.querySelector('#owner-results');
const log = document.querySelector('#history');
const chart = document.querySelector('#chart');
const choices = ['pizza', 'tacos'];
const label = { pizza: 'Pizza', tacos: 'Tacos' };
const local = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
function hourKey(timestamp) {
  const date = new Date(timestamp);
  return local.format(date.getTime() - (date.getMinutes() * 60 + date.getSeconds()) * 1000);
}
let updating = false;

function node(tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}

function hideResults() {
  panel.hidden = true;
  for (const choice of choices) document.getElementById(choice).textContent = '';
  log?.replaceChildren();
  chart?.replaceChildren();
}

function renderHistory(history) {
  const rows = [];
  const hours = new Map();
  for (const { choice, receivedAt } of history) {
    if (!choices.includes(choice) || !Number.isFinite(Date.parse(receivedAt))) continue;
    const hour = hourKey(receivedAt);
    if (!hours.has(hour)) hours.set(hour, { pizza: 0, tacos: 0 });
    hours.get(hour)[choice]++;
    const row = node('li', '');
    const time = node('time', local.format(new Date(receivedAt)));
    time.dateTime = receivedAt;
    row.append(node('strong', label[choice]), time);
    rows.push(row);
  }
  log.replaceChildren(...(rows.length ? rows.reverse() : [node('li', 'No votes yet.')]));
  const peak = Math.max(1, ...Array.from(hours.values()).flatMap(counts => choices.map(choice => counts[choice])));
  const groups = Array.from(hours, ([hour, counts]) => {
    const group = document.createElement('section');
    group.append(node('h3', hour));
    for (const choice of choices) {
      const row = document.createElement('p');
      row.className = 'chart-row';
      const value = counts[choice];
      const bar = document.createElement('meter');
      bar.className = 'chart-' + choice;
      bar.max = peak;
      bar.value = value;
      bar.setAttribute('aria-label', label[choice] + ' votes at ' + hour);
      row.append(node('span', label[choice]), bar, node('span', String(value)));
      group.append(row);
    }
    return group;
  });
  chart.replaceChildren(...(groups.length ? groups : [node('p', 'No votes yet.')]));
}

async function update() {
  if (updating) return;
  const key = location.hash.slice(1);
  if (!/^[a-f0-9]{64}$/.test(key)) {
    hideResults();
    message.textContent = 'Open the private results link to see totals.';
    return;
  }
  updating = true;
  try {
    const response = await fetch('./results.html', {
      method: 'POST', cache: 'no-store', referrerPolicy: 'no-referrer',
      headers: { 'Content-Type': 'text/html', Range: 'selector=#command', 'X-Poll-Key': key },
      body: '<span></span>', redirect: 'error'
    });
    if (location.hash.slice(1) !== key) return;
    if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) {
      hideResults();
      message.textContent = response.status === 401 || response.status === 403
        ? 'This private results link is invalid.'
        : 'Results aren’t available right now.';
      return;
    }
    const results = await response.json();
    if (location.hash.slice(1) !== key) return;
    for (const choice of choices) document.getElementById(choice).textContent = results.counts[choice];
    if (chart) renderHistory(results.history);
    panel.hidden = false;
    message.textContent = results.open ? 'Voting is open.' : results.now < results.opensAt ? 'Voting has not started.' : 'Voting is closed.';
  } catch {
    hideResults();
    message.textContent = 'Couldn’t load the results.';
  } finally {
    updating = false;
  }
}

void update();
setInterval(() => { if (!document.hidden) void update(); }, 3000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) void update(); });
window.addEventListener('hashchange', () => {
  hideResults();
  void update();
});
