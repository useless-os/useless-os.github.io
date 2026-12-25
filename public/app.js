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

let copied;
byId('copy-prompt').addEventListener('click', async () => {
  const prompt = byId('prompt-text');
  const label = byId('copy-prompt').querySelector('span');
  clearTimeout(copied);
  try {
    await navigator.clipboard.writeText(prompt.textContent);
    label.textContent = 'Copied!';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(prompt);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    label.textContent = 'Text selected · copy manually';
  }
  copied = setTimeout(() => { label.textContent = 'Copy prompt'; }, 3000);
});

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
