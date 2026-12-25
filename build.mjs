// Build an isolated guided preview from a reviewed, pinned Useless OS checkout.
// The live console's transport, login and device settings never enter the build.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildSkills } from './skills.mjs';

const source = process.argv[2];
assert(source, 'Run node build.mjs /path/to/useless_os');
const read = path => readFileSync(join(source, path), 'utf8');
const versionLine = read('Cargo.toml').match(/^version\s*=\s*"([^"]+)"/m);
assert(versionLine, 'Missing Useless OS version');
const releaseTag = 'v' + versionLine[1];
const write = (path, text) => writeFileSync(join('dist', path), text);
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
  .replace('type="submit" id="send" aria-label="Send"', 'type="button" id="send" aria-label="Send sample prompt"')
  .replace(/class="tab" data-tab="(desktop|agents|features|device)"/g,
    'class="tab" disabled title="Available on a connected device" data-tab="$1"');
const files = section(markup, '<div class="panel is-on" data-panel="files"', '<div class="panel" data-panel="features"');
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

// Serve each document together with the CSS and JS built for its exact markup.
// Hashes restrict the sandbox to the two reviewed blocks even on an opaque origin.
const css = read('web/app.css') + '\n' + readFileSync('public/console/preview.css', 'utf8');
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
${talk}${files}</section></div></div>
${inline('script', preview)}
</body></html>`;
assert(!/type="password"|<iframe|\/api\/|id="login"/.test(frame));
assert.equal((frame.match(/class="tab" disabled/g) || []).length, 4);
write('console/index.html', frame);

// Index only guide titles and headings. Never put private device state or HTML
// from Markdown into the page.
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const styles = readFileSync('public/style.css', 'utf8');
// The edited conversation is a static article. Only its public source links
// and bundled stylesheet are resolved at build time.
const storyStyle = styles.replaceAll('url("assets/', 'url("../assets/') +
  '\n' + readFileSync('story/style.css','utf8');
const story = readFileSync('story/index.html','utf8')
  .replace('<!-- styles -->', () => inline('style', storyStyle))
  .replaceAll('@@repo@@','https://github.com/rpgeeganage/useless_os/blob/v0.1.2/');
assert(!story.includes('@@') && story.includes('<style>'));
mkdirSync('dist/story', {recursive:true});
write('story/index.html', story);
mkdirSync('dist/skills', { recursive:true });
const navigation = readFileSync('navigation.js', 'utf8');
const catalog = buildSkills({source, client:process.argv[3], releaseTag, read, write, escape, inline, styles, navigation});
let home = readFileSync('public/index.html', 'utf8')
  .replaceAll('@@total@@', String(catalog.total))
  .replaceAll('@@clients@@', String(catalog.clients))
  .replaceAll('@@devices@@', String(catalog.devices))
  .replaceAll('@@imageRevision@@',catalog.revision);
assert(!home.includes('@@'), 'Missing homepage data');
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
  const url = 'https://github.com/rpgeeganage/useless_os/blob/' + releaseTag + '/docs/' + file;
  const attrs = 'data-search="' + escape([file, aliases[file], ...headers].join(' ')) + '"';
  const link = '<a href="' + url + '">';
  if (section(home, 'id="guides"', '<!-- search-catalog -->').includes(link))
    home = home.replace(link, () => link.slice(0, -1) + ' ' + attrs + '>');
  else extras.push('      <a hidden data-extra ' + attrs + ' href="' + url + '">' + escape(headers[0]) + ' <span>↗</span></a>');
}
assert(home.includes('<!-- search-catalog -->'));
assert(home.includes('/tree/' + releaseTag + '"'), 'Setup and preview releases differ');
for (const link of home.matchAll(/useless_os\/(?:blob|tree)\/([^/"]+)\/(?:docs|examples|SKILL.md)[^"]*/g)) {
  if (link[0] === 'useless_os/blob/34464ff/docs/DEBIAN_AGENT_API.md') continue;
  if (link[0] === 'useless_os/blob/34464ff/docs/OPENCLAW.md') continue;
  if (link[0] === 'useless_os/blob/8f7c6d8/docs/AGENT_DEPLOYMENT.md') continue;
  if (link[0] === 'useless_os/blob/8f7c6d8/skills/agent-deployment/SKILL.md') continue;
  assert.equal(link[1], releaseTag, 'Guide or example refers to a different release');
}
const app = readFileSync('public/app.js', 'utf8') + '\n' + navigation;
const version = digest(frame).slice(0, 16);
home = home.replace('      <!-- search-catalog -->', () => extras.join('\n'))
  .replace('<link rel="stylesheet" href="style.css">', () => inline('style', styles))
  .replace('<script defer src="app.js"></script>', '')
  .replace('console/index.html?case=27', 'console/index.html?case=27&amp;v=' + version)
  .replace('</body>', () => inline('script', app) + '\n</body>');
write('index.html', home);
// Before bundling, two published versions shared app.js. Give old cached HTML a
// single reload on a new URL, preserving the visitor's section and query string.
write('app.js', `if (document.querySelector('#demo') && !document.querySelector('#journey')) {
  const fresh = new URL(location.href);
  if (!fresh.searchParams.has('refresh')) {
    fresh.searchParams.set('refresh', '${digest(home).slice(0, 16)}');
    location.replace(fresh.href);
  }
} else {
${app}
}
`);
console.log('Indexed', docs.length, 'guides. Built guided Talk and Files views with both reference cases.');
