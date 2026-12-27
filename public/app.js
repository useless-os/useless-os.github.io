'use strict';

const byId = id => document.getElementById(id);
const tasks = {
  '27': 'A camera went offline. Did that stop the test? Send the sample prompt, then open Files to check the report.',
  '28': 'The next log ends in an abort. Is there enough evidence to name a cause? Send the prompt and check the report in Files.',
  note: 'Send the prompt to save a note in the simulated workspace. Open Files to read it back. Changing examples clears the demo.'
};
const taskButtons = document.querySelectorAll('[data-task]');
for (const button of taskButtons) button.addEventListener('click', () => {
  for (const other of taskButtons) other.setAttribute('aria-pressed', String(button === other));
  const task = button.dataset.task;
  byId('guide').textContent = tasks[task];
  const frame = document.querySelector('#demo iframe');
  const next = new URL(frame.src);
  next.searchParams.set('case', task);
  frame.src = next.href;
});
let pets = 0;
let nap;
const reaction = byId('reaction');
const restingLine = Array.from(reaction.childNodes);
byId('pet').addEventListener('click', () => {
  clearTimeout(nap);
  const thoughts = ['Five more minutes…', 'Still on duty.', 'Did you say treats?', 'Zzz…'];
  reaction.textContent = thoughts[pets++ % thoughts.length];
  nap = setTimeout(() => { reaction.replaceChildren(...restingLine); }, 2450);
});

function enableCopy(button, source) {
  const label = button.querySelector('span');
  const initial = label.textContent;
  let restore;
  button.addEventListener('click', async () => {
    clearTimeout(restore);
    try {
      await navigator.clipboard.writeText(source.textContent);
      label.textContent = 'Copied!';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(source);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      label.textContent = 'Text selected · copy manually';
    }
    restore = setTimeout(() => { label.textContent = initial; }, 3000);
  });
}
for (const button of document.querySelectorAll('[data-copy-task]')) {
  enableCopy(button,button.closest('article').querySelector('.starter-text'));
}
enableCopy(byId('copy-docker'), byId('docker-command'));
for (const button of document.querySelectorAll('[data-copy-source]')) {
  enableCopy(button, byId(button.dataset.copySource));
}

// Both callers use the same serialized job. Only the language changes.
const languages = byId('languages');
const action = JSON.parse(byId('external-source').textContent);
function chooseExample() {
  const selected = languages.querySelector('input:checked');
  action.args.text = selected.dataset.input;
  byId('resident-source').textContent = ['do',action.tool,action.args.target,action.args.text].join(' ');
  byId('external-source').textContent = JSON.stringify(action,null,2);
  byId('handoff-example').href = 'agents/?goal=run-code&example='+selected.value+'#brief';
  for (const caption of document.querySelectorAll('.job-window [data-copy-source] span')) {
    caption.textContent = 'Copy request';
  }
}
languages.addEventListener('change',chooseExample);
languages.hidden = false;
chooseExample();

for (const group of document.querySelectorAll('[data-picker]')) {
  const buttons = group.querySelectorAll('button[aria-controls]');
  for (const button of buttons) button.addEventListener('click', () => {
    for (const item of buttons) {
      item.setAttribute('aria-pressed', String(item === button));
      byId(item.getAttribute('aria-controls')).hidden = item !== button;
    }
  });
}
function openExample() {
  const button = Array.from(document.querySelectorAll('[data-picker] button[aria-controls]'))
    .find(item => '#' + item.getAttribute('aria-controls') === location.hash);
  if (!button) return;
  button.click();
  button.closest('[data-picker]').scrollIntoView?.({block:'start'});
}
openExample();
window.addEventListener('hashchange', openExample);
for (const link of document.querySelectorAll('[data-example]')) {
  link.addEventListener('click', () => document.querySelector('[data-task="' + link.dataset.example + '"]').click());
}
for (const link of document.querySelectorAll('[data-platform]')) {
  link.addEventListener('click', () => document.querySelector('[aria-controls="' + link.dataset.platform + '"]').click());
}

// Only include the selected, fixed test names. Keep the draft local until the user opens GitHub.
const reportLink = byId('report-test');
const reportURL = new URL(reportLink.href);
const checks = Array.from(document.querySelectorAll('.test-row input'));
function updateReport() {
  const selected = checks.filter(check => check.checked).map(check => '- ' + check.value);
  reportURL.searchParams.set('title', 'Test report · Useless OS · Latest release');
  reportURL.searchParams.set('body', [
    'Please remove secrets, private logs and identifying details before posting.',
    '', '## Setup', '- Latest release or local build', '- Docker, live ISO, VM disk or Pi',
    '- Host OS and CPU architecture', '- Model or provider, if used',
    '', '## What I tested', ...(selected.length ? selected : ['1. ']),
    '', '## What I expected', '', '## What happened', '', '## Can I repeat it?', ''
  ].join('\n'));
  reportLink.href = reportURL.href;
}
for (const check of checks) check.addEventListener('change', updateReport);
updateReport();

const routes = document.querySelectorAll('[data-path]');
const pathCopy = {
  question: '“Why did test run 27 stop?”',
  request: 'A2A · SendMessage',
  middle: 'Resident agent',
  decision: 'Investigates with the tools your policy allows.',
  'return-kind': 'Task result',
  response: 'An explanation',
  result: 'The disk filled while saving. The camera had recovered.',
  outcome: 'The resident agent interprets the log. For reasoning, configure a remote model or build the Local image.'
};
const directCopy = Object.fromEntries(Object.keys(pathCopy).map(id => [id, byId(id).textContent]));
for (const choice of routes) choice.addEventListener('click', () => {
  for (const other of routes) other.setAttribute('aria-pressed', String(other === choice));
  const mode = choice.dataset.path;
  byId('journey').dataset.mode = mode;
  for (const [id, value] of Object.entries(mode === 'direct' ? directCopy : pathCopy)) {
    byId(id).textContent = value;
  }
});

const query = byId('query');
const guides = Array.from(byId('guides').querySelectorAll('a'));
function search() {
  const terms = query.value.toLowerCase().trim().split(/\s+/);
  let hits = 0;
  for (const link of guides) {
    const content = (link.textContent + ' ' + (link.dataset.search || '')).toLowerCase();
    link.hidden = (!terms[0] && link.hasAttribute('data-extra')) || !terms.every(word => content.includes(word));
    if (!link.hidden) hits++;
  }
  byId('no-results').hidden = hits !== 0;
}
query.addEventListener('input', search);
document.addEventListener('keydown', event => {
  if (event.key === '/' && document.activeElement !== query && !event.ctrlKey && !event.metaKey && !event.altKey) {
    event.preventDefault();
    query.focus();
  }
});
search();
