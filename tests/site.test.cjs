const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { JSDOM, VirtualConsole } = require('jsdom');

const root = process.env.SITE_DIR || 'dist';
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const app = 'https://useless-os.github.io/';
function mount(t, example) {
  const frame = example !== undefined;
  const errors = [];
  const log = new VirtualConsole();
  log.on('jsdomError', error => errors.push(error.message));
  const dom = new JSDOM(read(frame ? 'console/index.html' : 'index.html'), {
    url: app + (frame ? 'console/index.html?case=' + example : ''),
    runScripts: 'outside-only', virtualConsole: log
  });
  t.after(() => { dom.window.close(); assert.deepEqual(errors, []); });
  const document = dom.window.document;
  assert.equal(document.querySelectorAll('script').length, 1);
  dom.window.eval(document.querySelector('script').textContent);
  const ids = Array.from(document.querySelectorAll('[id]'), n => n.id);
  assert.equal(ids.length, new Set(ids).size);
  return selector => {
    const node = document.querySelector(selector);
    assert.ok(node, 'Missing ' + selector);
    return node;
  };
}

test('public page points to a real source checkout and a sandboxed preview', t => {
  const find = mount(t);
  assert.match(find('main').textContent, /agent-native/i);
  assert.match(find('.debian-note').textContent, /Debian-first/);
  assert.match(find('.debian-note').textContent, /runs on Debian 13/i);
  assert.equal(find('.debian-note a').href,
    'https://github.com/rpgeeganage/useless_os/blob/34464ff/docs/DEBIAN_AGENT_API.md');
  assert.match(find('#thesis-title').textContent, /dependable capability/i);
  assert.match(find('.thesis').textContent, /Debian-first experimental infrastructure/i);
  assert.match(find('#openclaw-title').textContent, /computer it can explain/i);
  assert.equal(find('#openclaw a').href,
    'https://github.com/rpgeeganage/useless_os/blob/34464ff/docs/OPENCLAW.md');
  assert.match(find('#openclaw').textContent, /MCP stdio bridge/i);
  assert.equal(find('a[href="#openclaw"] span').textContent, 'OpenClaw');
  assert.match(find('a[href$="SKILL.md"]').href, /\/v0\.1\.2\/SKILL.md$/);
  assert.equal(find('a[href*="/pkgs/container/"]').href, 'https://github.com/rpgeeganage/useless_os/pkgs/container/useless_os');
  assert.equal(find('#demo iframe').getAttribute('sandbox'), 'allow-scripts');
  const version = createHash('sha256').update(read('console/index.html')).digest('hex').slice(0,16);
  const frameURL = id => app + 'console/index.html?case=' + id + '&v=' + version;
  assert.equal(find('#demo iframe').src, frameURL('27'));
  for (const link of find('body').querySelectorAll('a[href^="#"]')) {
    if (link.hash) find(link.hash);
  }
  for (const id of ['28', 'note', '27']) {
    find('[data-task="' + id + '"]').click();
    assert.equal(find('#demo iframe').src, frameURL(id));
    assert.equal(find('[data-task][aria-pressed="true"]').dataset.task, id);
  }
  const line = find('#reaction');
  assert.equal(line.textContent, 'might be AI slop 😄');
  const face = find('#reaction .smile');
  let settle;
  line.ownerDocument.defaultView.setTimeout = fn => { settle = fn; };
  find('#pet').click();
  assert.equal(line.textContent, 'Five more minutes…');
  settle();
  assert.equal(line.textContent, 'might be AI slop 😄');
  assert.equal(find('#reaction .smile'), face);
});

test('illustrated navigation preserves link labels, section targets and the shared drawings', t => {
  const drawings = new JSDOM(read('assets/menu.svg'), {contentType:'image/svg+xml'});
  t.after(() => drawings.window.close());
  const used = new Set();
  for (const section of ['', 'skills/', 'story/']) {
    const dom = new JSDOM(read(section + 'index.html'), {url:app + section});
    t.after(() => dom.window.close());
    const doc = dom.window.document;
    for (const link of doc.querySelectorAll('.menu a')) {
      assert.ok(link.querySelector('span').textContent.trim());
      assert.equal(link.querySelector('.menu-icon').getAttribute('aria-hidden'), 'true');
      if (link.getAttribute('href').startsWith('#')) assert.ok(doc.getElementById(link.hash.slice(1)));
    }
    for (const use of doc.querySelectorAll('.menu use')) {
      const url = new URL(use.getAttribute('href'), doc.URL);
      assert.equal(url.pathname, '/assets/menu.svg');
      const id = url.hash.slice(1);
      assert.equal(drawings.window.document.getElementById(id)?.localName, 'symbol', id);
      used.add(id);
    }
  }
  assert.equal(used.size, drawings.window.document.querySelectorAll('symbol').length);
});

test('both documents carry matching styles and scripts and preserve the complete square logo', t => {
  const find = mount(t);
  const consoleView = mount(t, '27');
  for (const get of [find, consoleView]) {
    assert.equal(get('html').querySelectorAll('link[rel="stylesheet"], script[src]').length, 0);
    assert.ok(get('style').textContent.length && get('script').textContent.length);
  }
  assert.equal(find('style').textContent, read('style.css'));
  assert.equal(consoleView('style').textContent, read('console/app.css') + '\n' + read('console/preview.css'));
  assert.equal(consoleView('script').textContent, read('console/demo.js'));
  const policy = consoleView('meta[http-equiv]').content;
  for (const tag of ['style', 'script']) {
    const hash = createHash('sha256').update(consoleView(tag).textContent).digest('base64');
    assert.ok(policy.includes(tag + "-src 'sha256-" + hash + "'"));
  }
  assert.equal(consoleView('#send').type, 'button');
  const image = find('#pet img');
  assert.equal(image.src, app + 'assets/logo.svg');
  assert.equal(image.width, image.height);
  const style = target => image.ownerDocument.defaultView.getComputedStyle(target);
  assert.equal(style(image).objectFit, 'contain');
  assert.equal(style(find('.dog')).overflow, 'visible');
  assert.equal(style(find('#pet')).overflow, 'visible');
});

test('the diagram switches the caller, protocol, result, artwork and model requirement together', t => {
  const find = mount(t);
  const journey = find('#journey');
  const shown = selector => journey.ownerDocument.defaultView.getComputedStyle(find(selector)).display !== 'none';
  for (const mode of ['direct','delegate','direct']) {
    find('[data-path="' + mode + '"]').click();
    const direct = mode === 'direct';
    assert.equal(journey.dataset.mode, mode);
    assert.equal(find('[data-path][aria-pressed=true]').dataset.path, mode);
    assert.equal(shown('#journey .file-art'), direct);
    assert.equal(shown('#journey .job-art'), !direct);
    assert.match(find('#request').textContent, direct ? /A2C · file.read/ : /A2A · SendMessage/);
    assert.match(find('#result').textContent, direct ? /02:16\s+disk full/ : /camera had recovered/);
    assert.match(find('#outcome').textContent, direct ? /without a model/ : /remote model/);
  }
});

test('case files select the right demo and setup even after changing examples', t => {
  const find = mount(t);
  for (const section of ['uses', 'platforms']) {
    const group = find('#' + section);
    const buttons = Array.from(group.querySelectorAll('button[aria-controls]'));
    assert.equal(buttons.length, section === 'uses' ? 5 : 4);
    for (const button of buttons) {
      button.click();
      assert.equal(group.querySelectorAll('article:not([hidden])').length, 1);
      assert.equal(group.querySelector('article:not([hidden])').id, button.getAttribute('aria-controls'));
      assert.equal(group.querySelectorAll('button[aria-pressed=true]').length, 1);
    }
  }
  find('[aria-controls="space"]').click();
  find('[data-platform="container"]').click();
  assert.equal(find('#container').hidden, false);
  find('[data-task="28"]').click();
  find('[aria-controls="investigate"]').click();
  find('[data-example="27"]').click();
  assert.equal(new URL(find('#demo iframe').src).searchParams.get('case'),'27');
});

test('the setup options match the release and copy the one-off Core command', async t => {
  const find = mount(t);
  assert.deepEqual(Array.from(find('#platforms').querySelectorAll('.image-names code'), n => n.textContent).sort(),
    ['amd64.img','amd64.iso','arm64.img','arm64.iso','pi-arm64.img'].map(name => 'useless-os-core-' + name));
  assert.match(find('#pi').textContent, /unverified/);
  assert.match(find('#iso').textContent, /starts fresh/);
  const button = find('#copy-docker');
  let copied = '';
  button.ownerDocument.defaultView.navigator.clipboard = {writeText: async text => { copied = text; }};
  button.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(copied,'docker run --rm ghcr.io/rpgeeganage/useless_os:v0.1.2 do disk.read');
  assert.match(button.textContent, /Copied/);
  assert.match(find('#copy-prompt').textContent, /Copy prompt/);
});

test('the feedback link opens a reviewable issue template without user data', t => {
  const find = mount(t);
  const url = new URL(find('#report-test').href);
  assert.equal(url.origin + url.pathname,'https://github.com/rpgeeganage/useless_os/issues/new');
  assert.match(url.searchParams.get('title'),/v0\.1\.2/);
  for (const term of ['remove secrets','Setup','What I tested','What I expected','What happened']) {
    assert.ok(url.searchParams.get('body').includes(term));
  }
  assert.equal(find('#testing').querySelectorAll('form,input:not([type="checkbox"])').length,0);
  const checks = Array.from(find('#testing').querySelectorAll('input[type="checkbox"]'));
  assert.equal(checks.length, 3);
  for (const check of checks) {
    check.click();
    const body = new URL(find('#report-test').href).searchParams.get('body');
    for (const item of checks) assert.equal(body.includes(item.value), item.checked);
  }
  for (const check of checks) check.click();
  assert.equal(find('#report-test').href, url.href);
});

test('guide index is searchable and resets to six starting points', t => {
  const find = mount(t);
  const box = find('#query');
  const index = find('#guides');
  const search = term => {
    box.value = term;
    box.dispatchEvent(new box.ownerDocument.defaultView.Event('input'));
    return Array.from(index.querySelectorAll('a:not([hidden])'), a => a.href);
  };
  assert.ok(index.children.length >= 22);
  for (const guide of index.querySelectorAll('a')) assert.ok(guide.href.includes('/blob/v0.1.2/docs/'));
  assert.ok(find('a[href$="RELEASE_READINESS.md"]').href.includes('/blob/v0.1.2/docs/'));
  assert.ok(search('approval').length);
  assert.ok(search('backup').some(href => href.endsWith('STATE.md')));
  assert.ok(search('evaluation').some(href => href.endsWith('ONLINE_EVAL.md')));
  assert.equal(search('not-in-the-catalog').length, 0);
  assert.equal(find('#no-results').hidden, false);
  assert.equal(search('').length, 6);
});

test('homepage leads to the skills library and copies only the selected starter', async t => {
  const find = mount(t);
  const hero = find('.pitch .primary');
  assert.equal(hero.href, app + 'skills/');
  assert.match(hero.textContent,/Explore 105 skills/);
  assert.match(find('.skill-key').textContent,/12 client skills in a reviewed setup snapshot.*93 device skills in v0.1.2/);
  const doc = hero.ownerDocument;
  const catalog = new JSDOM(read('skills/index.html')).window.document;
  assert.equal(catalog.querySelectorAll('.recipe').length,105);
  const pin = catalog.querySelector('.head .github').href.split('/').at(-2);
  let copied = '';
  doc.defaultView.navigator.clipboard = {writeText:async text => {copied = text;}};
  for (const [name,match,hash] of [
    ['image',/manifest, parts and final SHA-256/,'prepare'],
    ['eval',/last 24 hours/,'evaluate'],
    ['log',/run-27\.log/,'demo'],
    ['pair',/wait for my approval/,'setup']
  ]) {
    find('[aria-controls="' + name + '-task"]').click();
    const article = find('#start article:not([hidden])');
    assert.equal(article.id,name + '-task');
    assert.equal(doc.querySelectorAll('#start article:not([hidden])').length,1);
    assert.equal(article.querySelector('.prompt-top a').href,
      'https://github.com/rpgeeganage/useless_os/tree/' + (name === 'image' ? pin : 'v0.1.2'));
    assert.equal(article.querySelector('.inline').hash,'#' + hash);
    if (hash !== 'demo') assert.ok(catalog.getElementById(hash));
    article.querySelector('[data-copy-task]').click();
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(copied,article.querySelector('.starter-text').textContent);
    assert.match(copied,match);
    assert.match(article.querySelector('[data-copy-task]').textContent,/Copied/);
  }
  catalog.defaultView.close();
});

test('copy prompt includes approval and readback', async t => {
  const find = mount(t);
  const button = find('#copy-prompt');
  let copied = '';
  button.ownerDocument.defaultView.navigator.clipboard = {writeText: async text => { copied = text; }};
  button.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(copied, find('#prompt-text').textContent);
  assert.match(copied, /wait for my approval/);
  assert.match(copied, /read it back/);
  assert.match(button.textContent, /Copied/);
});

for (const [id, file, answer] of [
  ['27', 'report-27.txt', 'disk full while saving'],
  ['28', 'missing-28.txt', 'unknown'],
  ['note', 'treats.txt', 'Top shelf, behind the oats.']
]) {
  test('console example ' + id + ' shows the correct file and can replay', t => {
    const find = mount(t, id);
    const body = find('body');
    assert.equal(body.querySelectorAll('input[type=password], iframe, #login, #secret-form').length, 0);
    assert.equal(body.querySelectorAll('.tab:enabled').length, 2);
    assert.equal(find('#prompt').readOnly, true);
    assert.match(read('console/index.html'), /connect-src 'none'/);
    assert.doesNotMatch(read('console/demo.js'), /\/api\/|fetch\(|memory\.write|memory\.find/);
    if (id === '27') {
      assert.match(find('#source-lines').textContent, /camera restored/);
      assert.match(find('#source-lines').textContent, /disk full/);
    }
    if (id === '28') assert.doesNotMatch(find('#source-lines').textContent, /disk/);
    find('#send').click();
    assert.ok(find('.msg.agent').textContent.includes(file));
    find('#tab-files').click();
    assert.equal(body.dataset.tab, 'files');
    assert.equal(find('[data-name].is-on').dataset.name, file);
    assert.ok(find('#source-lines').textContent.includes(answer));
    if (id !== 'note') {
      find('[data-name$=".log"]').click();
      assert.ok(find('#source-lines').textContent.includes('abort'));
      find('[data-name="' + file + '"]').click();
      assert.ok(find('#source-lines').textContent.includes(answer));
    }
    find('#tab-talk').click();
    assert.equal(body.dataset.tab, 'talk');
    find('#send').click();
    assert.equal(body.querySelectorAll('.msg.agent').length, 0);
  });
}
