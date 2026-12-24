'use strict';

const byId = id => document.getElementById(id);
const demos = {
  '27': {
    question: 'Why did test run 27 stop?',
    stages: [
      ['file.read run-27.log', byId('screen').querySelector('pre').textContent, 'Read the report'],
      ['file.read report-27.txt', 'The disk filled while saving at 02:16.\nThe run stopped a minute later.\n\nThe camera recovered at 02:13 and calibration passed at 02:14. Check free space first.', 'Back to the log']
    ]
  },
  '28': {
    question: 'Did the disk fill up again in run 28?',
    stages: [
      ['file.read missing-28.log', '03:40  start\n03:41  temperature OK\n03:42  abort', 'Read the report'],
      ['file.read report-28.txt', 'Cause unknown.\n\nThe log records an abort. There is no disk error or other explanation in this run. Check the device logs around 03:42.', 'Back to the log']
    ]
  },
  memory: {
    question: 'Where did we hide the dog treats?',
    stages: [
      ['memory.write treats', '“Top shelf, behind the oats.”\n\nNote saved to the local computer.', 'Simulate a reboot'],
      ['boot', 'The computer restarted with the same storage.\nThe previous session is closed.', 'Find the note'],
      ['memory.find treats', 'Top shelf, behind the oats.\n\nThe dog would like to know why this was written down.', 'Try it again']
    ]
  }
};

let task = '27';
let stage = 0;
const taskButtons = document.querySelectorAll('[data-task]');
function showTask() {
  for (const button of taskButtons) button.setAttribute('aria-pressed', String(button.dataset.task === task));
  const demo = demos[task];
  const [command, output, next] = demo.stages[stage];
  byId('question').textContent = demo.question;
  const line = document.createElement('div');
  line.className = 'command';
  line.textContent = command;
  const contents = document.createElement('pre');
  contents.textContent = output;
  if (stage) contents.className = 'insight';
  byId('screen').replaceChildren(line, contents);
  byId('step').textContent = next;
}
for (const button of taskButtons) button.addEventListener('click', () => {
  task = button.dataset.task;
  stage = 0;
  showTask();
});
byId('step').addEventListener('click', () => {
  stage = (stage + 1) % demos[task].stages.length;
  showTask();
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

const query = byId('query');
const guides = Array.from(byId('guides').querySelectorAll('a'));
function search() {
  const terms = query.value.toLowerCase().trim().split(/\s+/);
  let hits = 0;
  for (const link of guides) {
    const content = (link.textContent + ' ' + (link.dataset.search || '')).toLowerCase();
    link.hidden = !terms.every(word => content.includes(word));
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
