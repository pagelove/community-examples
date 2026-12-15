const form = document.querySelector('form');
const buttons = Array.from(form.querySelectorAll('button'));
const statusText = document.querySelector('#poll-state');
const feedback = document.querySelector('#feedback');
let open = false;
let busy = false;
let confirmed = false;
let retry;
let closeTimer;

function controls() {
  for (const button of buttons) button.disabled = !open || busy || confirmed;
}

function closed() {
  open = false;
  statusText.textContent = 'This poll is closed.';
  controls();
}

async function loadStatus() {
  try {
    const started = performance.now();
    const response = await fetch('./vote.html', { cache: 'no-store' });
    if (!response.ok) throw Error('Poll unavailable');
    const state = await response.json();
    clearTimeout(closeTimer);
    if (state.opensAt !== null && state.now < state.opensAt) {
      open = false;
      statusText.textContent = 'Voting opens ' + new Date(state.opensAt).toLocaleString() + ' (your local time).';
      closeTimer = setTimeout(loadStatus, Math.min(15000, state.opensAt - state.now));
      controls();
      return;
    }
    if (!state.open) return closed();
    open = true;
    if (state.closesAt === null) statusText.textContent = '';
    else {
      statusText.textContent = 'Voting closes ' + new Date(state.closesAt).toLocaleString(undefined, {
        dateStyle: 'medium', timeStyle: 'short'
      }) + ' (your local time).';
      const delay = state.closesAt - state.now - (performance.now() - started) / 2;
      if (delay <= 2_147_483_647) closeTimer = setTimeout(closed, Math.max(0, delay));
    }
    controls();
  } catch {
    open = false;
    statusText.textContent = 'Couldn’t reach the poll. Retrying…';
    controls();
  }
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!open || busy || confirmed || !event.submitter) return;
  const choice = event.submitter.value;
  retry = retry?.choice === choice ? retry : { choice, id: crypto.randomUUID() };
  busy = true;
  controls();
  feedback.textContent = 'Sending your vote…';
  try {
    const send = () => fetch('./vote.html', {
      method: 'POST', redirect: 'error', cache: 'no-store',
      headers: {
        'Content-Type': 'text/html', Range: 'selector=#command',
        'X-Poll-Id': retry.id, 'X-Poll-Choice': retry.choice
      },
      body: '<span></span>'
    });
    let response = await send();
    // A newly uploaded site may briefly serve HTML instead of a receipt.
    // Retry once with the same ID. An HTML response never confirms a vote.
    if (response.ok && !response.headers.get('content-type')?.includes('application/json')) {
      await new Promise(resolve => setTimeout(resolve, 1500));
      if (!open) {
        feedback.textContent = 'We couldn’t confirm your vote before voting stopped.';
        return;
      }
      response = await send();
    }
    if (response.status === 410) {
      closed();
      feedback.textContent = 'Your vote arrived after the poll closed.';
      return;
    }
    if (!response.ok || !response.headers.get('content-type')?.includes('application/json') ||
        (await response.json()).accepted !== true) throw Error('Vote unconfirmed');
    confirmed = true;
    feedback.textContent = 'Thanks, your vote was counted.';
  } catch {
    feedback.textContent = 'Couldn’t confirm your vote. Choose the same option to try again.';
  } finally {
    busy = false;
    controls();
  }
});

void loadStatus();
document.addEventListener('visibilitychange', () => { if (!document.hidden) void loadStatus(); });
setInterval(() => { if (!document.hidden) void loadStatus(); }, 15000);
