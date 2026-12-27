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
  for (const panel of document.querySelectorAll('.panel')) {
    panel.classList.toggle('is-on', panel.dataset.panel === (tab === 'factory' ? 'factory' : 'files'));
  }
  for (const button of document.querySelectorAll('.tab')) {
    button.classList.toggle('is-on', button.dataset.tab === tab);
    button.setAttribute('aria-pressed', String(button.dataset.tab === tab));
  }
}
for (const tab of ['talk', 'factory', 'files']) {
  get('tab-' + tab).addEventListener('click', () => openTab(tab));
}
get('new-messages').addEventListener('click', () => {
  transcript.scrollTop = transcript.scrollHeight;
  get('new-messages').hidden = true;
});
get('new-thread').addEventListener('click', () => openTab('talk'));

function renderFiles() {
  const items = Array.from(workspace, ([name, value]) => ({name, kind: 'file', size: new Blob([value]).size}));
  get('file-count').textContent = items.length === 1 ? '1 file' : items.length + ' files';
  get('file-list').innerHTML = fileButtons(items, '');
  if (selectedFile) paintSource(workspace.get(selectedFile));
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
  get('new-messages').hidden = true;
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

// Illustrative timing and state only. The preview cannot contact a runtime.
const sampleTime = Date.UTC(2026, 0, 5, 13, 30);
const jobExample = (id, name, state, tool, offset, steps) => {
  const submitted_ms = sampleTime - offset;
  const started_ms = submitted_ms + 200;
  let end = started_ms;
  const history = steps.map(([action, status, duration_ms]) => ({
    action, status, duration_ms, at_ms: end += duration_ms
  }));
  return {
    id, name, tool, backend: 'docker', isolation: 'container', caller: id === 'sample-run' ? 'analyst' : 'builder',
    status: state, submitted_ms, started_ms, steps: history,
    stage: state === 'running' ? 'factory.test' : state === 'failed' ? 'factory.test' : 'run',
    stage_started_ms: end, finished_ms: state === 'running' ? null : end,
    verified: state === 'completed' ? true : null, cleanup: state === 'running' ? 'not_started' : 'clear'
  };
};
const start = ['sandbox.create','created',800];
const build = ['factory.build','built',400];
const cleanup = ['sandbox.remove','removed',400];
factoryData = {total:5, observed_ms:sampleTime, jobs:[
  jobExample('sample-run','answer-demo','completed','sandbox.run',3000,
    [start,['upload','passed',120],['run','passed',100],cleanup]),
  {...jobExample('sample-fix','fix-refunds','completed','factory.execute',55000,
    [start,['inspect','completed',200],['reproduce','confirmed',300],cleanup,
      ['implement','completed',600],start,['test','passed',900],cleanup,start,['holdout','failed',450],cleanup,
      ['implement','completed',800],start,['test','passed',880],cleanup,start,['holdout','passed',420],cleanup,
      ['review','completed',500],['attest','signed',30]]),
    verification:'passed', quality:{slowest_case_ms:420,integration_passed:2,mutations_killed:1}, coverage_percent:92, review_votes:[true], attempt:2, max_attempts:2, stage:'attest', telemetry:'exported', agent_calls:4, estimated_cost_micros:4800, dependency_count:0, inventory_partial:true},
  jobExample('sample-build','log-reviewer','running','factory.submit',5000,[start,build]),
  {...jobExample('sample-test','broken-suite','failed','factory.submit',30000,
    [start,build,['factory.test','failed',920],cleanup]), attention:['inspect_job']},
  {...jobExample('sample-export','queued-export','completed','sandbox.run',42000,
    [start,['run','passed',120],cleanup]), telemetry:'queued', attention:['export_queued']}
]};
renderPrograms([{caller:'builder',program:'refunds',name:'refund-repair',status:'completed',
  submitted_ms:sampleTime-60000,health:'passed',percent:10,
  stages:[{job:'fix-refunds',stage:'verify-refunds',status:'completed',duration_ms:6100}]}]);
renderDelivery([{caller:'builder',program:'refunds',health:'passed',percent:10,checked_ms:sampleTime-5000,
  schedule_enabled:true,schedule_kind:"invoke",schedule_status:"completed",backup_operation:"service-verify",backup_ms:sampleTime-64000,service:"active",environment:"testing",storage:"sqlite",restore_drill:"passed",service_observed_ms:sampleTime-18000,decision:'soaking',samples:24,failed:0,slow:0,
  budget:{objectives:1,calls:4,cost_micros:4800},
  incidents:[{cause:'output_mismatch',recovery:'rolled_back',status:'repaired',detected_ms:sampleTime-83000,verified_ms:sampleTime-60000}]}]);
renderAnalytics({window:5,terminal:4,verified_clear:3,queue:{p95_ms:200},
  execution:{p95_ms:Math.max(...factoryData.jobs.filter(j=>j.finished_ms).map(j=>j.finished_ms-j.started_ms))},
  recovered:1,retried:1,cleanup_pending:0,export_attention:1,estimated_cost_micros:4800,
  failure_stages:{'factory.test':1},unpriced_agent_jobs:0});
label('engine-count','1 registered');
get('engine-list').append(uiNode('li','Temporary job · builder · Docker · testing'));
renderJobs();
