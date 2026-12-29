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
  dom.window.HTMLElement.prototype.scrollIntoView = function() {};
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

test('homepage groups the eight secondary guides into accessible pairs', t => {
  const find = mount(t);
  const nav = find('#how-tos nav[aria-label="More factory guides"]');
  const pairs = Array.from(nav.children, group => Array.from(group.querySelectorAll('a'), link => {
    assert.ok(link.textContent.trim());
    assert.ok(link.querySelector('svg[aria-hidden="true"]'));
    return link.getAttribute('href');
  }));
  assert.deepEqual(pairs, [
    ['how-to/program/', 'how-to/model/'],
    ['how-to/service/', 'how-to/maintenance/'],
    ['how-to/metrics/', 'how-to/observability/'],
    ['isolation/', 'validation/']
  ]);
});

test('public page points to a real source checkout and a sandboxed preview', t => {
  const find = mount(t);
  assert.match(find('main').textContent, /agent-native/i);
  assert.match(find('.debian-note').textContent, /Debian-first/);
  assert.match(find('.debian-note').textContent, /Latest release/);
  assert.equal(find('.debian-note a').href,
    'https://github.com/rpgeeganage/useless_os/releases/latest');
  assert.match(find('#thesis-title').textContent, /One computer/i);
  assert.match(find('.thesis').textContent, /GET \/a2c\/tools/);
  assert.match(find('#openclaw-title').textContent, /meet Debian/i);
  assert.equal(find('#openclaw a').href,
    'https://github.com/rpgeeganage/useless_os/blob/main/docs/OPENCLAW.md');
  assert.match(find('#openclaw').textContent, /MCP stdio bridge/i);
  assert.equal(find('a[href="#openclaw"] span').textContent, 'OpenClaw');
  assert.match(find('a[href$="SKILL.md"]').href, /\/main\/SKILL.md$/);
  assert.equal(find('a[href*="/pkgs/container/"]').href, 'https://github.com/rpgeeganage/useless_os/pkgs/container/useless_os');
  assert.equal(find('#demo iframe').getAttribute('sandbox'), 'allow-scripts');
  const assetKey = createHash('sha256').update(read('console/index.html')).digest('base64url').slice(0,16);
  const frameURL = id => app + 'console/index.html?case=' + id + '&asset=' + assetKey;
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
  assert.equal(line.textContent, 'Dreaming of treats… 😄');
  const face = find('#reaction .smile');
  let settle;
  line.ownerDocument.defaultView.setTimeout = fn => { settle = fn; };
  find('#pet').click();
  assert.equal(line.textContent, 'Five more minutes…');
  settle();
  assert.equal(line.textContent, 'Dreaming of treats… 😄');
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
  assert.equal(copied,'docker run --rm --pull=always ghcr.io/rpgeeganage/useless_os:latest do disk.read');
  assert.match(button.textContent, /Copied/);
  assert.match(find('#copy-prompt').textContent, /Copy prompt/);
});

test('the feedback link opens a reviewable issue template without user data', t => {
  const find = mount(t);
  const url = new URL(find('#report-test').href);
  assert.equal(url.origin + url.pathname,'https://github.com/rpgeeganage/useless_os/issues/new');
  assert.match(url.searchParams.get('title'),/Latest release/);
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
  assert.ok(index.children.length >= 27);
  for (const guide of index.querySelectorAll('a')) assert.ok(guide.href.includes('/blob/main/docs/') || guide.href.startsWith(app+'how-to/') || ['/isolation/','/validation/'].includes(guide.pathname) || guide.href===app+'#verification');
  assert.ok(search('private verification').includes(app+'#verification'));
  assert.ok(find('#verification #verification-brief').textContent.includes('without submitting work'));
  assert.ok(search('validation tracker').includes(app+'validation/'));
  assert.ok(search('firecracker').includes(app+'isolation/'));
  assert.ok(search('factory.resume').includes(app+'how-to/recovery/'));
  assert.ok(search('rust').includes(app+'how-to/build/'));
  assert.ok(find('a[href$="RELEASE_READINESS.md"]').href.includes('/blob/main/docs/'));
  for (const [term, guide] of [['factory.execute','FACTORY_WORKFLOWS'],['OTLP','FACTORY_WORKFLOWS'],['capacity.read','FEATURES'],['factory.solve','SOFTWARE_FACTORY'],['sandbox.run','OPENSHELL'],['factory.submit','SOFTWARE_FACTORY'],['sandbox.create','OPENSHELL'],['factory.run','SOFTWARE_FACTORY'],['agent.deploy','AGENT_DEPLOYMENT'],['MCP','OPENCLAW'],
    ['GET /a2c/tools','DEBIAN_AGENT_API'],['web console','GUIDE']]) {
    assert.ok(search(term).some(href => href.endsWith(guide + '.md')),term);
  }
  assert.ok(search('approval').length);
  assert.ok(search('failover').includes(app+'how-to/pool/'));
  assert.ok(search('templates').includes(app+'how-to/templates/'));
  assert.ok(search('backup').includes(app+'how-to/backup/'));
  assert.ok(search('backup').some(href => href.endsWith('STATE.md')));
  assert.ok(search('PostgreSQL').some(href => href.endsWith('FACTORY_APPLICATIONS.md')));
  assert.ok(search('evaluation').some(href => href.endsWith('ONLINE_EVAL.md')));
  assert.equal(search('not-in-the-catalog').length, 0);
  assert.equal(find('#no-results').hidden, false);
  assert.equal(search('').length, 6);
});

test('homepage leads to the skills library and copies only the selected starter', async t => {
  const find = mount(t);
  const hero = find('.pitch .primary');
  assert.equal(hero.href, app + 'skills/');
  assert.match(hero.textContent,/Explore 121 skills/);
  assert.doesNotMatch(find('.pitch p').textContent,/Docker|OpenShell|Python/);
  assert.ok(find('.field-call a[href="how-to/tasks.json"]'));
  assert.match(find('#openshell').textContent,/Docker, OpenShell or an experimental gVisor or Kata adapter/);
  assert.ok(find('a[href$="GUIDE.md#monitor-the-factory"]'));
  assert.match(find('.skill-key').textContent,/20 client skills on main.*101 device skills on main/);
  const doc = hero.ownerDocument;
  const catalog = new JSDOM(read('skills/index.html')).window.document;
  assert.equal(catalog.querySelectorAll('.recipe').length,121);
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
      'https://github.com/rpgeeganage/useless_os/tree/main');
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
    assert.equal(body.querySelectorAll('.tab:enabled').length, 3);
    assert.equal(body.querySelectorAll('.tab:disabled, #engine-route').length,0);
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
    find('#tab-factory').click();
    assert.equal(body.dataset.tab,'factory');
    assert.ok(find('#panel-factory').classList.contains('is-on'));
    assert.equal(body.querySelectorAll('#engine-check, #job-action, #job-confirm, #factory-refresh').length,0);
    assert.match(find('#job-report').textContent,/Matched/);
    assert.match(find('#job-report').textContent,/LanguagePython/);
    assert.match(find('#factory-note').textContent,/Sample data.*Read only/);
    assert.equal(find('#factory-quick').hidden,false);
    for (const id of ['active','work','export','delivery']) assert.equal(find('#'+id+'-count').textContent,'1');
    assert.equal(body.querySelectorAll('#factory-pause,#engine-route,#job-confirm,#job-apply,#metrics-export,#engine-links a').length,0);
    assert.doesNotMatch(read('console/demo.js'),/factory\.intervene|factory\.cancel|request\s*\(|sendBeacon|WebSocket|localStorage|sessionStorage/);
    assert.match(find('#program-outcomes').textContent,/1 of 1 finished objectives.*USD 0\.004800/);
    assert.equal(find('#program-outcomes').hidden,false);
    assert.equal(body.querySelectorAll('#runtime-samples li').length,2);
    assert.match(find('#runtime-samples').textContent,/3 samples · Mean 55 ms · p95 82 ms/);
    assert.match(find('#runtime-samples').textContent,/No samples/);
    assert.match(find('#job-breakdown').textContent,/1 job retained a session/);
    find('[data-view=delivery]').click();
    assert.ok(find('#delivery-window').open);
    assert.match(find('#delivery-list').textContent,/Maintenance paused/);
    find('[data-view=work]').click();
    assert.match(find('#job-report').textContent,/Tests only · No install or worker run/);
    find('[data-view=export]').click();
    assert.match(find('#job-report').textContent,/LanguageNode.js.*Provisioning retries1.*Telemetryqueued/);
    find('[data-view=active]').click();
    assert.match(find('#job-report').textContent,/log-reviewer/);
    find('#program-timeline button').click();
    assert.match(find('#job-report').textContent,/fix-refunds/);
    find('[data-job=sample-session]').click();
    assert.match(find('#job-report').textContent,/intentionally open for reuse/);
    assert.doesNotMatch(find('#job-report').textContent,/Cleanup needs confirmation|Retry cleanup/);
    assert.match(find('#factory-budget').textContent,/2 parallel jobs/);
    assert.match(find('#delivery-list').textContent,/10% canary/);
    assert.match(find('#delivery-list').textContent,/24 sampled/);
    assert.match(find('#delivery-list').textContent,/Last service status active at/);
    assert.match(find('#delivery-list').textContent,/Last backup activity/);
    assert.match(find('#delivery-list').textContent,/SQLite/);
    assert.match(find('#delivery-list').textContent,/Restore drill passed/);
    assert.match(find('#delivery-list').textContent,/Reserved today/);
    assert.match(find('#delivery-list').textContent,/rolled back/i);
    assert.match(find('#job-window-note').textContent,/3 of 5 finished jobs verified/);
    assert.match(find('#job-breakdown').textContent,/factory.test/);
    assert.match(find('#program-timeline').textContent,/refunds.*Canary 10%/);
    assert.match(find('#program-trend').textContent,/verify/);
    assert.equal(body.querySelector('#metrics-export'),null);
    [...body.querySelectorAll('#factory-jobs button')].find(button=>button.textContent.includes('fix-refunds')).click();
    assert.match(find('#job-report').textContent,/Independent checkspassed/);
    assert.match(find('#job-report').textContent,/Worker line coverage92%/);
    assert.match(find('#job-report').textContent,/Reviewer votesApprove/);
    assert.match(find('#job-report').textContent,/2 of 2/);
    find('[data-jobs=attention]').click();
    assert.match(find('#job-report').textContent,/broken-suite/);
    assert.match(find('#job-report').textContent,/factory.testfailed/);
    [...body.querySelectorAll('#factory-jobs button')].find(button=>button.textContent.includes('queued-export')).click();
    assert.match(find('#job-report').textContent,/Telemetry queued for retry/);
    assert.match(find('#job-report .job-state.good').textContent,/completed/i);
    find('[data-jobs=active]').click();
    assert.match(find('#job-report').textContent,/log-reviewer/);
    find('#tab-talk').click();
    assert.equal(body.dataset.tab, 'talk');
    find('#send').click();
    assert.equal(body.querySelectorAll('.msg.agent').length, 0);
  });
}

test('pages use evergreen release links, including metadata and generated copy', t => {
  for (const name of ['index.html','skills/index.html','story/index.html','console/index.html']) {
    const dom = new JSDOM(read(name),{url:app + name});
    t.after(() => dom.window.close());
    const doc = dom.window.document;
    for (const el of doc.querySelectorAll('a[href],meta[content]')) {
      const link = el.href || el.content;
      if (!link.includes('/rpgeeganage/useless_os/')) continue;
      assert.doesNotMatch(link, /\/(?:blob|tree)\/(?!main(?:[\/#]|$))|\/releases\/(?!latest$)|\/commit\//);
    }
    const publicText = doc.body.textContent;
    assert.doesNotMatch(publicText, /\bv?\d+\.\d+\.\d+\b|\b[0-9a-f]{40}\b|\bcommit\b/i);
  }
  const find = mount(t);
  assert.match(find('#image-task .starter-text').textContent,/latest release/i);
  assert.match(find('#platforms a[href$="releases/latest"]').textContent,/Latest release/);
});

test('examples distinguish direct tools, reviewed workers and sandbox requirements', t => {
  const find = mount(t);
  for (const [group, choices] of [
    ['idea', {'ask-agent':'factory.plan','ask-files':'file.read', 'ask-health':'disk.read', 'ask-jobs':'job.preview'}],
    ['openclaw', {'claw-read':'run-27.log','claw-save':'file.write','claw-check':'shell call'}],
    ['factory-request', {'resident-job':'do sandbox.run','external-job':'POST /a2c'}],
    ['openshell', {'tests-pass':'test_total','tests-fail':'Blocked'}],
    ['continuity', {'service-write':'POST','service-retry':'GET','service-restore':'signature','service-upgrade':'pending'}],
    ['workflow', {'first-fix':'58.00',repaired:'42.00'}],
    ['deploy', {board:'Physical boot',server:'existing Debian VM'}]
  ]) {
    for (const [id, copy] of Object.entries(choices)) {
      find('[aria-controls="' + id + '"]').click();
      assert.equal(find('#' + group + ' [aria-pressed=true]').getAttribute('aria-controls'),id);
      for (const key of Object.keys(choices)) assert.equal(find('#' + key).hidden,key !== id);
      assert.ok(find('#' + id).textContent.includes(copy));
    }
  }
  assert.match(find('#deploy').textContent,/Experimental on main/);
  assert.match(find('#deploy').textContent,/Projects need approval/);
  for (const guide of ['planning','application']) assert.ok(find('#deploy a[href="how-to/'+guide+'/"]'));
  assert.match(find('#continuity a[href="how-to/storage/"]').textContent,/SQLite, PostgreSQL or MySQL/);
  assert.ok(find('#continuity a[href="how-to/transfer/"]'));
  assert.match(find('#deploy').textContent,/require a container, gateway, gVisor or microVM/);
  assert.ok(find('#deploy a[href="isolation/"]') && find('#deploy a[href="validation/#runtime-coverage"]'));
  assert.match(find('#openshell').textContent,/Experimental on main/);
  assert.match(find('#openshell .button').href,/OPENSHELL\.md#agent-workflow$/);
  assert.match(find('#tests-fail').textContent,/sandbox.remove/);
  assert.doesNotMatch(find('#tests-fail').textContent,/Completed/);
  assert.ok(find('#deploy .button').href.endsWith('/how-to/program/'));
  assert.match(find('#openclaw').textContent,/live Gateway run is still unverified/);
  assert.equal(find('#deploy .inline').href,app + 'skills/#handoff');
});

test('agent software factory requests match across callers and copy only the example', async t => {
  const find = mount(t);
  assert.match(find('#deploy').textContent, /Agent software factory · Experimental on main/);
  assert.match(find('#factory-request').textContent, /factory\.solve.*one fix/s);
  assert.match(find('#deploy').textContent,/factory\.negotiate.*factory\.objective.*four jobs/s);
  assert.match(find('#openshell').textContent,/Prometheus.*factory\.metrics.*factory\.progress/s);
  assert.ok(find('#delivery a[href="how-to/rollout/"]'));
  assert.match(find('#workflow').textContent,/factory\.execute.*factory\.artifacts.*factory\.event.*factory\.publish/s);
  assert.match(find('#workflow').textContent,/Incident jobs cannot publish/);
  assert.match(find('#workflow').textContent,/scripted agents/);
  assert.match(find('#deploy').textContent,/Live gVisor and microVM trials are pending/);
  assert.match(find('#openshell').textContent, /factory\.submit/);
  assert.match(find('#tests-pass').textContent, /sandbox\.remove/);
  assert.match(find('#factory-request').textContent, /inline_python/);
  const request = JSON.parse(find('#external-source').textContent);
  assert.equal(request.tool, 'sandbox.run');
  assert.equal(request.type, 'ACTION');
  assert.ok(request.session_id && request.tool_call_id);
  assert.deepEqual(JSON.parse(request.args.text), {python:'print(6 * 7)', expect:'42'});
  assert.equal(find('#resident-source').textContent,
    ['do', request.tool, request.args.target, request.args.text].join(' '));
  let copied;
  const {navigator} = find('body').ownerDocument.defaultView;
  Object.defineProperty(navigator, 'clipboard', {value:{writeText:async value => {copied = value;}}});
  for (const id of ['resident', 'external']) {
    find('[aria-controls="' + id + '-job"]').click();
    find('[data-copy-source="' + id + '-source"]').click();
    await Promise.resolve();
    assert.equal(copied,find('#' + id + '-source').textContent);
  }
});

test('all public pages share navigation, current location and working local links', () => {
  const tasks = JSON.parse(read('how-to/tasks.json'));
  const routes = ['', 'agents/', 'story/', 'skills/', 'isolation/', 'validation/', 'how-to/',
    ...Object.values(tasks).map(task => new URL(task.guide).pathname.slice(1))];
  const paths = ['#start','how-to/','skills/','#demo','#deploy','#factory-request','isolation/','validation/','#docs'];
  let footer;
  for (const route of routes) {
    const dom = new JSDOM(read(route+'index.html'),{url:app+route});
    const doc = dom.window.document;
    const primary = doc.querySelector('.topbar .menu');
    assert.deepEqual([...primary.querySelectorAll('a')].map(a=>a.href),paths.map(path=>app+path),route);
    const here = paths.filter(path=>route.startsWith(path));
    assert.deepEqual([...primary.querySelectorAll('[aria-current]')].map(a=>a.href),here.map(path=>app+path),route);
    const links = [...doc.querySelectorAll('footer a')].map(a=>a.href.replace(/#$/,''));
    assert.ok(links.includes(app+'LICENSE.txt') && links.includes(app+'story/'));
    footer ??= links;
    assert.deepEqual(links,footer,route);
    for (const anchor of doc.querySelectorAll('a[href]')) {
      const url = new URL(anchor.href);
      if (url.origin !== new URL(app).origin) continue;
      const file = url.pathname.slice(1) + (url.pathname.endsWith('/')?'index.html':'');
      assert.ok(fs.existsSync(path.join(root,file)),route+' → '+url);
      if (url.hash) assert.ok(read(file).includes('id="'+url.hash.slice(1)+'"'),route+' → '+url);
    }
    dom.window.close();
  }
});
