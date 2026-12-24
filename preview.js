// Only use reference data packaged with this website. The real UI renderers
// above are included by build.mjs. No login, live transport or operator actions.
const get = id => document.getElementById(id);
const transcript = get('transcript');
const promptBox = get('prompt');
const example = new URLSearchParams(window.location.search).get('case');
const sample = example === 'note' ? null : samples[example === '28' ? 28 : 27];
const workspace = new Map();
let selectedFile = '';
let answered = false;

function openTab(tab) {
  document.body.dataset.tab = tab;
  for (const button of document.querySelectorAll('.tab')) {
    button.classList.toggle('is-on', button.dataset.tab === tab);
    button.setAttribute('aria-pressed', String(button.dataset.tab === tab));
  }
}
for (const tab of ['talk', 'files']) {
  get('tab-' + tab).addEventListener('click', () => openTab(tab));
}
get('tabs-more').addEventListener('click', () => {
  const tabs = document.querySelector('.tabs');
  tabs.scrollLeft = tabs.scrollLeft + 140 >= tabs.scrollWidth - tabs.clientWidth ? 0 : tabs.scrollLeft + 140;
});
get('new-thread').addEventListener('click', () => openTab('talk'));

function renderFiles() {
  const items = Array.from(workspace, ([name, value]) => ({name, kind: 'file', size: new Blob([value]).size}));
  get('file-count').textContent = items.length === 1 ? '1 file' : items.length + ' files';
  get('file-list').innerHTML = fileButtons(items, '');
  if (selectedFile) {
    paintSource(workspace.get(selectedFile));
    get('source-log').querySelector('.source-head span').textContent =
      selectedFile.endsWith('.log') ? 'Source log' : 'File preview';
  }
}
get('file-list').addEventListener('click', event => {
  const button = event.target.closest('button[data-name]');
  if (!button || !workspace.has(button.dataset.name)) return;
  selectedFile = button.dataset.name;
  renderFiles();
  get('file-list').querySelector('.is-on')?.focus({preventScroll: true});
});

const question = sample
  ? 'Read ' + sample.log + '. Write ' + sample.report + ' with the cause of the abort. If there is no evidence, say unknown.'
  : 'Write “Top shelf, behind the oats.” to treats.txt.';
function reset() {
  workspace.clear();
  selectedFile = '';
  if (sample) {
    selectedFile = sample.log;
    workspace.set(sample.log, sample.text);
  }
  get('source-log').hidden = !sample;
  renderFiles();
  answered = false;
  transcript.replaceChildren();
  addLine('status', sample
    ? 'Sample log staged. Send the prepared prompt, then check Files.'
    : 'Send the prepared prompt, then open Files to check the saved note.');
  promptBox.value = question;
  growPrompt();
  get('send').setAttribute('aria-label', 'Send sample prompt');
  get('status-text').textContent = 'ready · scripted demo';
  openTab('talk');
}
function submit() {
  if (answered) {
    reset();
    return;
  }
  addLine('user', question);
  selectedFile = sample ? sample.report : 'treats.txt';
  workspace.set(selectedFile, sample ? sample.answer : 'Top shelf, behind the oats.');
  let reply = 'Saved the sample note to treats.txt.';
  if (sample) {
    reply = sample === samples[27]
      ? 'The camera recovered at 02:13. The disk filled while saving at 02:16, just before the abort. See report-27.txt.'
      : 'The cause is unknown. The log shows a temperature check and an abort, with no recorded fault. See missing-28.txt.';
  }
  addLine('agent', reply);
  renderFiles();
  answered = true;
  promptBox.value = 'Replay this example';
  growPrompt();
  get('send').setAttribute('aria-label', 'Replay example');
  get('status-text').textContent = 'sample complete · check Files';
}
// The frame deliberately cannot submit forms, even if a browser blocks the submit event.
get('send').addEventListener('click', submit);
get('composer').addEventListener('submit', event => event.preventDefault());
promptBox.addEventListener('keydown', event => {
  if (event.key === 'Enter') {
    event.preventDefault();
    submit();
  }
});
get('utc-clock').textContent = utcStamp(false);
window.addEventListener('resize', growPrompt);
reset();
