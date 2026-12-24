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
  document.querySelector('#demo iframe').src = 'console/index.html?case=' + task;
});
let pets = 0;
let nap;
byId('pet').addEventListener('click', () => {
  clearTimeout(nap);
  const thoughts = ['Five more minutes…', 'Still on duty.', 'Did you say treats?', 'Zzz…'];
  byId('reaction').textContent = thoughts[pets++ % thoughts.length];
  nap = setTimeout(() => { byId('reaction').textContent = ''; }, 2450);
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
for (const choice of routes) choice.addEventListener('click', () => {
  for (const other of routes) other.setAttribute('aria-pressed', String(other === choice));
  const direct = choice.dataset.path === 'direct';
  byId('request').textContent = direct ? 'A2C · file.read' : 'A2A · SendMessage';
  byId('middle').textContent = direct ? 'Policy check' : 'Resident agent + policy';
  byId('response').textContent = direct ? 'Log contents' : 'Task result';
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
