const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {JSDOM, VirtualConsole} = require('jsdom');

const root = process.env.SITE_DIR || 'dist';
const origin = 'https://useless-os.github.io/';
function openPage(t, path = 'skills/', hash = '') {
  const errors = [];
  const dom = new JSDOM(readFileSync(join(root,path,'index.html'),'utf8'), {
    url:origin + path + hash, runScripts:'outside-only',
    virtualConsole:new VirtualConsole().on('jsdomError', error => errors.push(error.message))
  });
  t.after(() => { dom.window.close(); assert.deepEqual(errors,[]); });
  const doc = dom.window.document;
  const ids = Array.from(doc.querySelectorAll('[id]'), el => el.id);
  assert.equal(new Set(ids).size,ids.length);
  for (const item of doc.querySelectorAll('[aria-controls]')) {
    assert.ok(doc.getElementById(item.getAttribute('aria-controls')));
  }
  assert.equal(doc.scripts.length,1);
  dom.window.eval(doc.scripts[0].textContent);
  return doc;
}

test('catalog links point to current guides and distinguish client and device skills', t => {
  const doc = openPage(t);
  const base = 'https://github.com/rpgeeganage/useless_os/blob/';
  const pin = doc.querySelector('.root-skill').href.slice(base.length).split('/')[0];
  assert.equal(pin,'main');
  assert.equal(doc.querySelectorAll('.recipes [data-group=client]').length,20);
  assert.equal(doc.querySelectorAll('.recipes [data-group=device]').length,101);
  const names = new Set();
  for (const row of doc.querySelectorAll('.recipes li')) {
    const name = row.querySelector('strong').textContent;
    const url = row.querySelector('a').href;
    const path = row.dataset.group === 'client' ? pin + (name === 'useless-os' ? '/SKILL.md' : '/skills/' + name + '/SKILL.md')
      : 'main/trusted/skills/' + name + '/SKILL.md';
    assert.equal(url,base + path);
    names.add(name);
  }
  assert.equal(names.size,121);
  assert.equal(doc.querySelectorAll('[data-category=Factory]').length,15);
  const added = Array.from(doc.querySelectorAll('.recipes [data-group=device]'))
    .filter(row=>row.querySelector('.recipe-meta').textContent.includes('Main only'))
    .map(row=>row.querySelector('strong').textContent);
  assert.deepEqual(added.sort(),['build-worker','check-factory-job','diagnose-factory','inspect-patch','operate-program','repair-project','run-sandbox','solve-python']);
  assert.match(doc.querySelector('#catalog .lead').textContent,/latest release includes 93 device skills/);
  assert.equal(doc.querySelectorAll('[data-category=Images]').length,4);
  assert.equal(doc.querySelectorAll('#builds .skill-links a').length,4);
  assert.doesNotMatch(doc.scripts[0].textContent,/fetch\s*\(|XMLHttpRequest|sendBeacon|localStorage/);
  assert.match(doc.querySelector('style').textContent,/url\("\.\.\/assets\/bricolage\.woff2"\)/);
});

test('six workflow tabs are shareable with a working return link to the alert', t => {
  const doc = openPage(t,'skills/','#review');
  assert.equal(doc.querySelector('#review').hidden,false);
  assert.match(doc.querySelector('#review').textContent,/no general malware sandbox/);
  const url = new URL(doc.querySelector('#review a[href^="../"]').href);
  assert.equal(url.pathname,'/');
  const home = openPage(t,'',url.hash);
  assert.equal(home.querySelector('#alert-review').hidden,false);
  assert.equal(home.querySelector('#investigate').hidden,true);
  assert.equal(home.querySelector('#alert-review a').href,doc.URL);
  for (const id of ['setup','prepare','read','evaluate','review','handoff']) {
    doc.querySelector('[aria-controls="' + id + '"]').click();
    assert.equal(doc.querySelector('.panels article:not([hidden])').id,id);
    assert.equal(doc.querySelectorAll('.panels article:not([hidden]) li').length,4);
    assert.equal(doc.querySelectorAll('.map-head [aria-pressed=true]').length,1);
    assert.equal(doc.location.hash,'#' + id);
  }
});

test('location, topic, multiword search, pagination and reset agree', t => {
  const doc = openPage(t);
  const byId = id => doc.getElementById(id);
  const visible = () => Array.from(doc.querySelectorAll('.recipes li:not([hidden]) strong'), el=>el.textContent);
  const change = (id,value) => {
    byId(id).value = value;
    byId(id).dispatchEvent(new doc.defaultView.Event(id === 'find' ? 'input':'change'));
  };
  assert.equal(visible().length,12);
  byId('more').click();
  assert.equal(visible().length,24);
  doc.querySelector('[data-kind=client]').click();
  assert.equal(visible().length,12);
  assert.equal(byId('more').hidden,false);
  byId('more').click();
  assert.equal(visible().length,20);
  assert.equal(byId('more').hidden,true);
  change('category','Deployment');
  assert.deepEqual(visible(),['agent-deployment']);
  change('category','Images');
  assert.deepEqual(visible().sort(),['build-docker','build-images','download-release','pull-core']);
  change('find','GHCR');
  assert.deepEqual(visible(),['pull-core']);
  doc.querySelector('[data-kind=device]').click();
  assert.equal(byId('category').value,'');
  change('category','Files');
  change('find','read-file');
  assert.ok(visible().includes('read-file'));
  change('category','');
  change('find','download file');
  assert.ok(visible().includes('download-file'));
  change('find','no-such-skill-xyz');
  assert.equal(visible().length,0);
  assert.match(byId('count').textContent,/No matches/);
  byId('clear').click();
  assert.equal(byId('count').textContent,'12 of 121 skills');
  while (!byId('more').hidden && visible().length < 121) byId('more').click();
  assert.equal(visible().length,121);
  assert.equal(byId('more').hidden,true);
});
