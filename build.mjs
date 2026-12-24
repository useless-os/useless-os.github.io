// Build an isolated guided preview from a reviewed, pinned Useless OS checkout.
// The live console's transport, login and device settings never enter the build.
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const source = process.argv[2];
assert(source, 'Run node build.mjs /path/to/useless_os');
const read = path => readFileSync(join(source, path), 'utf8');
const write = (path, text) => writeFileSync(join('dist', path), text);
function section(text, start, end) {
  const first = text.indexOf(start);
  const last = text.indexOf(end, first + start.length);
  assert(first >= 0 && last > first, 'Console changed. Review section ' + start);
  return text.slice(first, last);
}

cpSync('public', 'dist', { recursive: true });
mkdirSync('dist/console', { recursive: true });
for (const asset of ['app.css', 'logo.svg']) cpSync(join(source, 'web', asset), 'dist/console/' + asset);
const markup = read('web/index.html');
const script = read('web/app.js');
const talk = section(markup, '<div class="shell">', '<div class="panel" data-panel="desktop"')
  .replace(/<form id="secret-form"[\s\S]*?<\/form>/, '')
  .replace('id="prompt"', 'id="prompt" readonly')
  .replace('Tell me what you want', 'Read-only sample prompt')
  .replace('Enter sends · Shift + Enter adds a line', 'Sample prompt · Press Enter or the arrow to send')
  .replace('src="/logo.svg"', 'src="logo.svg"')
  .replace('Device online', 'Simulation')
  .replace('this device', 'Guided preview')
  .replace('>LIVE<', '>DEMO<')
  .replace('Local / Starting', 'Scripted')
  .replace('Local / Starting', 'Scripted')
  .replace('>mind<', '>Sample replies<')
  .replace('>--:-- UTC · mind<', '>Sample prompt · Tap the arrow to send<')
  .replace('aria-label="Send"', 'aria-label="Send sample prompt"')
  .replace(/class="tab" data-tab="(desktop|agents|features|device)"/g,
    'class="tab" disabled title="Available on a connected device" data-tab="$1"');
const files = section(markup, '<div class="panel is-on" data-panel="files"', '<div class="panel" data-panel="features"');
const frame = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; form-action 'none'; base-uri 'none'; connect-src 'none'">
<title>Useless OS · Guided console simulation</title>
<link rel="stylesheet" href="app.css">
<link rel="stylesheet" href="preview.css">
</head>
<body data-tab="talk">
${talk}${files}</section></div></div>
<script src="demo.js"></script>
</body></html>`;
assert(!/type="password"|<iframe|\/api\/|id="login"/.test(frame));
assert.equal((frame.match(/class="tab" disabled/g) || []).length, 4);
write('console/index.html', frame);
const renderers = [
  section(script, 'function escapeHtml(', 'function setStatus('),
  section(script, 'function fileButtons(', 'async function previewFile('),
  section(script, 'function growPrompt(', 'promptBox.addEventListener("input"')
].join('\n');
const samples = {};
for (const [id, log, report] of [
  [27, 'run-27.log', 'report-27.txt'],
  [28, 'missing-28.log', 'missing-28.txt']
]) {
  samples[id] = { log, report, text: read('examples/bench/' + log),
    answer: read('examples/bench/expected/' + report) };
}
const preview = "'use strict';\nconst samples = " + JSON.stringify(samples) + ';\n' +
  renderers + readFileSync('preview.js', 'utf8');
assert(!/\bfetch\s*\(|XMLHttpRequest|\/api\/|localStorage|sessionStorage|sendBeacon/.test(preview));
write('console/demo.js', preview);

// Index only guide titles and headings. Never put private device state or HTML
// from Markdown into the page.
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
let home = readFileSync('public/index.html', 'utf8');
const extras = [];
const aliases = {
  'AGENT_SETUP.md': 'agent-native installation pairing setup approval',
  'ONLINE_EVAL.md': 'online evaluation evidence collection',
  'EVAL_API.md': 'online evaluation reader',
  'IMAGE.md': 'Raspberry Pi virtual machine',
  'LLM.md': 'inference model weights',
  'STATE.md': 'persistent files storage backup'
};
const docs = readdirSync(join(source, 'docs')).filter(file => /^[a-z0-9_-]+\.md$/i.test(file)).sort();
for (const file of docs) {
  const markdown = read('docs/' + file).replace(/^\x60{3}[\s\S]*?^\x60{3}/gm, '');
  const headers = Array.from(markdown.matchAll(/^#{1,4} (.+)$/gm), match => match[1]);
  assert(headers.length > 0, file + ' has no heading');
  const url = 'https://github.com/rpgeeganage/useless_os/blob/main/docs/' + file;
  const attrs = 'data-search="' + escape([file, aliases[file], ...headers].join(' ')) + '"';
  const link = '<a href="' + url + '">';
  if (section(home, 'id="guides"', '<!-- search-catalog -->').includes(link))
    home = home.replace(link, () => link.slice(0, -1) + ' ' + attrs + '>');
  else extras.push('      <a hidden data-extra ' + attrs + ' href="' + url + '">' + escape(headers[0]) + ' <span>↗</span></a>');
}
assert(home.includes('<!-- search-catalog -->'));
write('index.html', home.replace('      <!-- search-catalog -->', () => extras.join('\n')));
console.log('Indexed', docs.length, 'guides. Built guided Talk and Files views with both reference cases.');
