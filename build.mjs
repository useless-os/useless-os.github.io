import {verificationPanel,writeVerification} from './agents/verification.mjs';
import {monitoring,previewGauges,walkthrough} from './agents/monitoring.mjs';
import {buildDirectory, discovery} from './agents/catalog.mjs';
import {sandboxExample} from './agents/sandbox.mjs';
import {buildHandoff} from './agents/page.mjs';
import {withNavigation} from './navigation.mjs';
// Build an isolated guided preview from a reviewed, pinned Useless OS checkout.
// The live console's transport, login and device settings never enter the build.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildReferences } from './how-to/reference.mjs';
import { buildHowTos } from './how-to/build.mjs';
import { buildSkills } from './skills.mjs';

const [source,client] = process.argv.slice(2);
assert(source && client, 'Run node build.mjs /path/to/release /path/to/main');
const current = path => readFileSync(join(client, path), 'utf8');
const read = path => readFileSync(join(source, path), 'utf8');
const repo = 'https://github.com/rpgeeganage/useless_os/blob/main/';
// The public compatibility note must be reviewed when the release gains factory support.
assert(!JSON.parse(read('trusted/policy.json')).actions.includes('factory.onboard'),
  'Recheck the latest release and update the factory compatibility note');
const written = [];
const write = (path, text) => {
  if (path.endsWith('.html') && path !== 'console/index.html') {
    // Let clients discover the small directory before the inline stylesheet.
    assert(text.includes('</title>'));
    text = text.replace('</title>', () => '</title>\n'+discovery(path));
  }
  assert(!written.includes(path),'Duplicate output '+path);
  written.push(path);
  writeFileSync(join('dist', path), text);
};
const digest = (text, encoding = 'hex') => createHash('sha256').update(text).digest(encoding);
function inline(tag, text) {
  assert(!text.toLowerCase().includes('</' + tag), 'Unexpected closing tag in ' + tag);
  return '<' + tag + '>' + text + '</' + tag + '>';
}
function section(text, start, end) {
  const first = text.indexOf(start);
  const last = text.indexOf(end, first + start.length);
  assert(first >= 0 && last > first, 'Console changed. Review section ' + start);
  return text.slice(first, last);
}

cpSync('public', 'dist', { recursive: true });
mkdirSync('dist/console', { recursive: true });
for (const asset of ['app.css', 'logo.svg']) cpSync(join(client, 'web', asset), 'dist/console/' + asset);
const markup = current('web/index.html');
const script = current('web/app.js');
const talk = section(markup, '<div class="shell">', '<div class="panel" data-panel="desktop"')
  .replace(/<form id="secret-form"[\s\S]*?<\/form>/, '')
  .replace('id="prompt"', 'id="prompt" readonly')
  .replace('Tell me what you want', 'Read-only sample prompt')
  .replace('Enter sends · Shift + Enter adds a line', 'Sample prompt · Press Enter or the arrow to send')
  .replace('src="/logo.svg"', 'src="logo.svg"')
  .replace('this device', 'Guided preview')
  .replace('role="status">Connecting', 'role="status">Simulation')
  .replace('id="profile-flag" hidden>', 'id="profile-flag">DEMO')
  .replace('id="profile-name">Unknown', 'id="profile-name">Sample')
  .replace('id="inference-state">Unknown', 'id="inference-state">Scripted')
  .replace('id="model-name">—', 'id="model-name">None')
  .replace('id="phone-meta">Connecting', 'id="phone-meta">Scripted demo')
  .replace('id="phone-foot">--:-- UTC', 'id="phone-foot">Tap the arrow to send')
  .replace('id="status-text">Connecting', 'id="status-text">Scripted demo')
  .replace('>Operator<', '>Sample task<')
  .replace('Operator conversation', 'Sample conversation')
  .replace('Ask the resident agent…', 'Read-only sample prompt')
  .replace('type="submit" id="send" aria-label="Send"', 'type="button" id="send" aria-label="Send sample prompt"')
  .replace(/<button type="button" class="tab" data-tab="(?:desktop|agents|features|device)"[^>]*>[^<]+<\/button>/g,'');
const files = section(markup, '<div class="panel is-on" data-panel="files"', '<div class="panel" data-panel="features"')
  .replace('Operator workspace', 'Sample workspace')
  .replace('<button id="preview-refresh" type="button">Refresh</button>', '<span>Read only</span>');
// Import only read-only presentation and filter handlers. No device transport.
const factoryPanel = section(markup, '<div class="panel" data-panel="factory"', '<div class="panel" data-panel="agents"')
  .replace(/<div class="factory-tools">[\s\S]*?<\/div>/, '')
  .replace(/<label id="route-picker"[\s\S]*?<\/label>/, '')
  .replace(/<button id="metrics-export".*?<\/button>/, '')
  .replace(/<button id="engine-check".*?<\/button>/, '')
  .replace(/<button type="button" id="job-action"[\s\S]*?<\/div>/, '')
  .replace('Checking device jobs…', 'Sample data · Read only · No device connected')
  .replace('Checking…', 'Docker')
  .replace('<p id="factory-budget"></p>', '<p id="factory-budget">Large · 2 parallel jobs · 8 total including queued</p>')
  .replace('Connection unchecked', 'Simulated connection')
  .replace('Check the runtime to see its capabilities.', 'Python input enabled · Generation off')
  .replace('A maintainer can connect dashboard links in factory/interfaces.json.',
    'On your device, open configured dashboards here and check runtime health.')
  .replace('Operator view ·', 'Sample view ·');
const renderers = [
  section(script, 'function label(', 'function errorText('),
  'let factoryData, chosenJob = "", jobFilter = "all";',
  section(script, 'function uiNode(', 'function closeConfirmation()'),
  section(script, 'function renderJob(', '  const control = get("job-action")')
    .replace(/^  if \(pendingAction .*$/m, '') + '}\n',
  section(script, 'function renderPrograms(rows = [])', 'function updateFactoryNote()'),
  section(script, 'function escapeHtml(', 'function setStatus('),
  section(script, 'function fileButtons(', 'async function previewFile('),
  section(script, 'function growPrompt(', 'promptBox.addEventListener("input"')
].join('\n');
const samples = {};
for (const [id, log, report] of [
  [27, 'run-27.log', 'report-27.txt'],
  [28, 'missing-28.log', 'missing-28.txt']
]) {
  for (const path of ['examples/bench/' + log, 'examples/bench/expected/' + report])
    assert.equal(read(path), current(path), 'Review updated demo evidence in ' + path);
  samples[id] = { log, report, text: read('examples/bench/' + log),
    answer: read('examples/bench/expected/' + report) };
}
const preview = "'use strict';\nconst samples = " + JSON.stringify(samples) + ';\n' +
  'const previewGauges = '+JSON.stringify(previewGauges)+';\n'+renderers + readFileSync('preview.js', 'utf8') + '\n' +
  section(script, 'function renderQuickViews(', 'function renderEngine(') +
  section(script, 'get("job-find").addEventListener', 'get("job-action").addEventListener');
assert(!/\bfetch\s*\(|XMLHttpRequest|\/api\/|localStorage|sessionStorage|sendBeacon/.test(preview));
write('console/demo.js', preview);

// Serve each document together with the CSS and JS built for its exact markup.
// Hashes restrict the sandbox to the two reviewed blocks even on an opaque origin.
const css = current('web/app.css') + '\n' + readFileSync('public/console/preview.css', 'utf8');
const frame = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${digest(preview,'base64')}'; style-src 'sha256-${digest(css,'base64')}'; img-src 'self' https://useless-os.github.io; form-action 'none'; base-uri 'none'; connect-src 'none'">
<title>Useless OS · Guided console simulation</title>
${inline('style', css)}
</head>
<body data-tab="talk">
${talk}${files}${factoryPanel}</section></main></div>
${inline('script', preview)}
</body></html>`;
assert(!/type="password"|<iframe|\/api\/|id="login"|Connecting|id="preview-refresh"/.test(frame));
assert.deepEqual([...frame.matchAll(/<button [^>]*id="tab-([a-z]+)"/g)].map(m=>m[1]),['talk','factory','files']);
assert(!/id="(?:engine-route|engine-check|job-action|job-confirm|job-apply|factory-refresh|factory-pause|metrics-export)"/.test(frame));
write('console/index.html', frame);

// Index only guide titles and headings. Never put private device state or HTML
// from Markdown into the page.
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const [reset, homepage] = readFileSync('public/style.css', 'utf8').split('/* navigation */');
assert(reset && homepage, 'Keep the shared navigation after the site reset');
const sharedStyles = reset + readFileSync('navigation.css','utf8');
const styles = sharedStyles + homepage + readFileSync('agents/monitoring.css','utf8') + readFileSync('agents/verification.css','utf8');
write('style.css', styles);
// The edited conversation is a static article. Only its public source links
// and bundled stylesheet are resolved at build time.
const storyStyle = styles.replaceAll('url("assets/', 'url("../assets/') +
  '\n' + readFileSync('story/style.css','utf8');
const story = withNavigation(readFileSync('story/index.html','utf8'), '../', 'story/')
  .replace('<!-- styles -->', () => inline('style', storyStyle))
  .replaceAll('@@repo@@',repo);
assert(!story.includes('@@') && story.includes('<style>'));
mkdirSync('dist/story', {recursive:true});
write('story/index.html', story);
mkdirSync('dist/skills', { recursive:true });
const navigation = readFileSync('navigation.js', 'utf8') + '\n' + readFileSync('agents/tools.js','utf8');
buildReferences({current, write, repo, escape, inline, styles:sharedStyles, navigation});
const howTos = buildHowTos({current, write, repo, escape, inline, styles:sharedStyles, navigation});
const catalog = buildSkills({source, client, repo, read, write, escape, inline, styles, navigation});
const sample = sandboxExample(escape);
const monitor = monitoring(howTos.index);
let home = withNavigation(readFileSync('public/index.html', 'utf8'), '', '')
  .replace('@@verification@@', () => verificationPanel(escape,howTos.index))
  .replace('@@monitoring@@', () => walkthrough(monitor))
  .replace('@@languageRadios@@', () => sample.radios)
  .replace('@@residentSource@@', () => sample.resident)
  .replace('@@externalSource@@', () => sample.external)
  .replaceAll('@@guideCount@@', String(howTos.count))
  .replaceAll('@@total@@', String(catalog.total))
  .replaceAll('@@clients@@', String(catalog.clients))
  .replaceAll('@@devices@@', String(catalog.devices));
assert(!home.includes('@@'), 'Missing homepage data');
// Keep the interactive example tied to actions actually exercised by the live check.
const project = section(home, 'id="deploy"', 'id="uses"');
const smoke = current('scripts/factory_smoke.py') + current('scripts/workflow_smoke.py') + current('scripts/factory_benchmark.py') + current('scripts/controller_smoke.py') + current('scripts/continuity_smoke.py') + current('scripts/service_smoke.py') + current('scripts/maturity_smoke.py');
const benchmark = JSON.parse(current('docs/validation/controller.json'));
assert(benchmark.scripted && !benchmark.independent && benchmark.physical_devices === 0);
assert.equal(benchmark.projects.length,4);
assert(benchmark.projects.every(job=>job.verified && job.cleanup==='clear'));
assert(benchmark.pool.profiles===2 && benchmark.pool.requests===6 && benchmark.pool.journal_reopened);
assert(benchmark.coverage_gate_rejected && benchmark.original_regression_blocked);
assert(benchmark.delivery.promotions===2 && benchmark.delivery.rollback && benchmark.delivery.health==='passed');
assert(current('src/factory/docker.rs').includes('--runtime=runsc') && current('src/capacity.rs').includes('factory-gvisor'));
const programs = JSON.parse(current('docs/validation/programs.json'));
assert(programs.scripted && programs.hosts===1 && programs.physical_trials===0);
assert.deepEqual(programs.activated_and_invoked,['go','make','node','python','rust']);
for (const check of ['two_repositories','partial_group_rejected','failed_probe_recovery','scoped_metrics']) {
  assert(programs.passed.includes(check),'Review program evidence for '+check);
}
const continuity = JSON.parse(current('docs/validation/continuity.json'));
assert(continuity.scripted && !continuity.external_writes && continuity.physical_trials===0);
const evidence = continuity.checks.flatMap(({script,passed})=>{
  assert(current(script).length);
  return passed;
});
for (const result of ['continuous_baseline','serve_during_build','approved_cross_revision_rollback',
  'fault_rollback','one_approved_repair','agent_service_start','duplicate_write','failed_health_rollback',
  'compatible_upstream_reconciliation','signed_record_restore','active_restore_refused','tampered_backup_refused',
  'canary_request_deduplication','low_traffic_rollback','prepared_owner_draft','scheduled_invoke',
  'offline_dependency_update','unavailable_dependency_blocked','api_starter','escaped_html_starter','batch_starter','scheduled_starter']) {
  assert(evidence.includes(result), 'Review service and recovery evidence for '+result);
}
const applications = JSON.parse(current('docs/validation/applications.json'));
assert(applications.scripted && !applications.external_writes &&
  applications.physical_trials===0 && applications.independent_trials===0);
const outcomes = applications.checks.flatMap(check=>{
  for (const script of check.scripts || [check.script]) assert(current(script).length);
  return check.passed;
});
for (const outcome of ['approved_counter_intake','dry_run','child_cancellation','restart_reused_verified_child',
  'scheduled_restore_drill','signed_transfer','independent_rebuild','readback_on_second_home',
  'receipt_after_interruption','migration_rollback']) {
  assert(outcomes.includes(outcome),'Review application evidence for '+outcome);
}
const storage = applications.checks.find(check=>check.engines);
assert.deepEqual(storage.engines,['SQLite','PostgreSQL','MySQL']);
assert(storage.remote_only.includes('no_local_fallback'));
for (const engine of storage.engines) {
  assert(home.includes(engine) && current('docs/FACTORY_APPLICATIONS.md').includes(engine),
    'Review service database choices for '+engine);
}
const factory = current('src/factory.rs');
const policies = ['trusted', 'image'].map(dir => JSON.parse(current(dir + '/policy.json')).actions);
const guide = current('docs/FACTORY_HOWTOS.md') + current('docs/SOFTWARE_FACTORY.md') + current('docs/OPENSHELL.md') + current('docs/FACTORY_WORKFLOWS.md');
for (const [, action] of project.matchAll(/<code>((?:sandbox|factory)\.[a-z]+)<\/code>/g)) {
  assert(factory.includes('"' + action + '"') && smoke.includes('"' + action + '"')
    && policies.every(actions => actions.includes(action)) && guide.includes(action),
    'Recheck sandbox example ' + action);
}
assert(smoke.includes('test_total') && project.includes('test_total'), 'Update the example log result');
for (const runtime of ['docker','openshell']) {
  assert(project.toLowerCase().includes(runtime) && guide.toLowerCase().includes(runtime)
    && smoke.includes('"' + runtime + '"') && current('src/factory/' + runtime + '.rs').includes('Engine for '),
    'Recheck runtime support for ' + runtime);
}
const refund = current('examples/factory/factory.yaml');
assert(refund.includes('input: "50 -8"') && refund.includes('expect: "42"') &&
  smoke.includes('sum(abs(x)') && project.includes('58.00') && project.includes('42.00'),
  'Recheck the scripted refund repair and independent acceptance case');
assert(current('src/factory/docker.rs').includes('--runtime=kata') && guide.includes('kata_runtime_unavailable')
  && current('src/capacity.rs').includes('factory-kata'), 'Recheck Kata and device requirements');
assert(current('src/factory/jobs/metrics.rs').includes('useless_factory_') &&
  current('src/web.rs').includes('/a2c/metrics'), 'Review metric extraction and access controls');
const extras = [...howTos.links];
const aliases = {
  'PR_VERIFICATION.md':'verification check-fix pull request PR independent test private cases receipt verify_check factory.discover factory.onboard factory.submit factory.status recovery rollout review',
  'PR_TRIAL.md':'blinded replay synthetic historical reviewer evidence false alerts trial',
  'VERIFIER_HOST.md':'privacy isolated runtime capacity headroom restore edge device verifier',
  'ISOLATION.md': 'microVM Firecracker Kata microkernel sandbox gateway routing container factory.onboard',
  'VALIDATION.md': 'validation tracker results live hardware physical Raspberry Pi conformance',
  'FACTORY_APPLICATIONS.md': 'applications requirements planning environment program lifecycle simulation cost cancellation dependency storage database SQLite PostgreSQL MySQL private profile transfer export restore drills specialist selection',
  'FACTORY_MATURITY.md': 'templates starter app scheduled job API upstream changes backup restore SQLite alert SLO targets thresholds device failover offline dependency upgrade',
  'FACTORY_CONTINUITY.md': 'continuous deployment canary gated approval service API rollback snapshots budgets SQLite storage cleanup health repair incidents maintenance',
  'FACTORY_AUTONOMY.md': 'factory.negotiate factory.objective factory.progress factory.rollout factory.memory factory.schedule programs specialists maintenance canary shared builds',
  'FACTORY_OPERATIONS.md': 'factory.metrics Prometheus dashboards extraction gauges factory.prepare offline wheel cache coverage reviews controller scheduling deployment promotion rollback worker health device pool queue',
  'FACTORY_HOWTOS.md': 'how-to recipes sandbox recovery factory.resume --recover Go Node Rust issue draft observability collector isolation',
  'FACTORY_WORKFLOWS.md': 'factory.discover factory.execute factory.event factory.artifacts factory.publish factory.yaml pipeline verified patch repair incident regression private checks signed evidence CycloneDX SBOM GitHub draft PR A2A OpenTelemetry OTLP',
  'FEATURES.md': 'features.json hardware flags limitations CPU RAM container quota cgroup capacity.read queue parallel jobs Debian microVM Kata',
  'OPENSHELL.md': 'agent.sandbox sandbox.run inline_python generate_python sandbox.create sandbox.status sandbox.remove factory.build factory.test OpenShell Docker runtime Python Make test suite repository GitHub',
  'SOFTWARE_FACTORY.md': 'agent software factory agent.factory factory.solve factory.submit factory.status factory.jobs factory.cancel factory.plan factory.install factory.run factory.list factory.remove SKILL.md repository worker OpenShell Docker sandbox',
  'LIMITS.md': 'caller isolation named workspace execution boundaries',
  'AGENT_DEPLOYMENT.md': 'agent.deployments agent.deploy service runtime operator handoff',
  'DEBIAN_AGENT_API.md': 'GET /a2c/tools discovery contract capabilities scope',
  'GUIDE.md': 'operator web console tabs Talk Factory Desktop Files Features Agents Device factory.monitor factory.intervene runtime dashboard monitoring cleanup',
  'OPENCLAW.md': 'OpenClaw Gateway MCP stdio bridge',
  'AGENT_SETUP.md': 'agent-native installation pairing setup approval',
  'ONLINE_EVAL.md': 'online evaluation evidence collection',
  'EVAL_API.md': 'online evaluation reader',
  'IMAGE.md': 'Raspberry Pi virtual machine',
  'LLM.md': 'inference model weights',
  'STATE.md': 'persistent files storage backup'
};
const references = [];
const docs = readdirSync(join(client, 'docs')).filter(file => /^[a-z0-9_-]+\.md$/i.test(file)).sort();
for (const file of docs) {
  const markdown = current('docs/' + file).replace(/^\x60{3}[\s\S]*?^\x60{3}/gm, '');
  const headers = Array.from(markdown.matchAll(/^#{1,4} (.+)$/gm), match => match[1]);
  assert(headers.length > 0, file + ' has no heading');
  const reference = {'ISOLATION.md':'isolation/', 'VALIDATION.md':'validation/'}[file];
  const url = reference || repo + 'docs/' + file;
  references.push({title:headers[0],source_url:repo+'docs/'+file,raw_url:'https://raw.githubusercontent.com/rpgeeganage/useless_os/main/docs/'+file});
  const attrs = 'data-search="' + escape([file, aliases[file], ...headers].join(' ')) + '"';
  const link = '<a href="' + url + '">';
  if (section(home, 'id="guides"', '<!-- search-catalog -->').includes(link))
    home = home.replace(/id="guides"[\s\S]*?<!-- search-catalog -->/, guides =>
      guides.replace(link, () => link.slice(0, -1) + ' ' + attrs + '>'));
  else extras.push('      <a hidden data-extra ' + attrs + ' href="' + url + '">' + escape(headers[0]) + ' <span>' + (reference?'→':'↗') + '</span></a>');
}
assert(home.includes('<!-- search-catalog -->'));
const app = readFileSync('public/app.js', 'utf8') + '\n' + navigation;
const assetKey = digest(frame, 'base64url').slice(0, 16);
home = home.replace('      <!-- search-catalog -->', () => extras.join('\n'))
  .replace('<link rel="stylesheet" href="style.css">', () => inline('style', styles))
  .replace('<script defer src="app.js"></script>', '')
  .replace('console/index.html?case=27', 'console/index.html?case=27&amp;asset=' + assetKey)
  .replace('</body>', () => inline('script', app) + '\n</body>');
write('index.html', home);
// Before bundling, two published versions shared app.js. Give old cached HTML a
// single reload on a new URL, preserving the visitor's section and query string.
write('app.js', `if (document.querySelector('#demo') && !document.querySelector('#journey')) {
  const fresh = new URL(location.href);
  if (!fresh.searchParams.has('refresh')) {
    fresh.searchParams.set('refresh', '${digest(home, 'base64url').slice(0, 16)}');
    location.replace(fresh.href);
  }
} else {
${app}
}
`);
// Check every generated page including metadata, copied text and hidden search entries.
const pages = [...written.filter(path=>path.endsWith('index.html') && !path.startsWith('console/')), 'agents/index.html'];
buildDirectory({write,current,tasks:howTos.index,skills:catalog.entries,docs:references,pages});
writeVerification({write,current,tasks:howTos.index});
write('agents/monitoring.json',JSON.stringify(monitor,null,2)+'\n');
buildHandoff({write,tasks:howTos.index,escape,styles:sharedStyles,inline,navigation,repo,monitor});
for (const path of written) {
  const page = readFileSync(join('dist', path), 'utf8');
  const pinned = page.replace(/\sd="[^"]+"/g, '').match(/\bv\d+\.\d+\b|(?<![\w.])\d+\.\d+\.\d+(?![\w.])|\b[a-f0-9]{40}\b|\/releases\/tag\/|\/commit\//i);
  assert(!/useless_os\/(?:blob|tree)\/(?!main[\/"#])|useless_os\/releases\/(?!latest")/.test(page),
    path + ' must link to the latest release or main');
  assert(!pinned, path + ' exposes a version or revision. Review ' + pinned?.[0]);
  for (const [,target,fragment] of page.matchAll(/useless_os\/(?:blob|tree)\/main\/([^"#?\s)]+)(?:#([^"\s)]+))?["\)]/g)) {
    if (!/\.(md|py|rs|log|txt)$/.test(target)) continue;
    const contents = current(target);
    if (!fragment) continue;
    const anchors = [...contents.matchAll(/^#{1,6} (.+)$/gm)].map(([,heading]) =>
      heading.trim().toLowerCase().replace(/[^\p{L}\p{N}_ -]/gu,'').replaceAll(' ','-'));
    assert(anchors.includes(fragment), 'Check guide link ' + target + '#' + fragment);
  }
}
console.log('Built', howTos.files.length, 'how-to pages. Indexed', docs.length, 'guides. Built guided Talk, Factory and Files views with sample jobs and both reference cases.');
