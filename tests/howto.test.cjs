const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync, existsSync} = require('node:fs');
const {JSDOM} = require('jsdom');

const origin = 'https://useless-os.github.io';
function load(t, route) {
  const dom = new JSDOM(readFileSync('dist'+route+'index.html','utf8'), {
    url:origin+route, runScripts:'outside-only'
  });
  t.after(()=>dom.window.close());
  const doc=dom.window.document;
  assert.equal(doc.querySelector('link[rel="canonical"]').href,origin+route);
  assert.equal(doc.querySelectorAll('h1').length,1);
  for (const link of doc.querySelectorAll('a, img, use, link[rel=icon]')) {
    const url = new URL(link.getAttribute('href') || link.getAttribute('src'), doc.URL);
    if (url.origin !== origin) {
      assert.ok(url.href==='https://github.com/useless-os' ||
        /^https:\/\/github\.com\/rpgeeganage\/useless_os(?:\/|$)/.test(url.href),url.href);
      continue;
    }
    const local='dist'+url.pathname+(url.pathname.endsWith('/')?'index.html':'');
    assert.ok(existsSync(local), local);
    if (url.hash) assert.ok(readFileSync(local,'utf8').includes('id="'+url.hash.slice(1)+'"'), url.href);
  }
  assert.doesNotMatch(doc.body.textContent.replaceAll("127.0.0.1","loopback"),/\b[0-9a-f]{40}\b|\bv?\d+\.\d+\.\d+\b/);
  assert.doesNotMatch(doc.querySelector('script').textContent,/fetch\(|XMLHttpRequest|localStorage|sendBeacon/);
  dom.window.eval(doc.querySelector('script').textContent);
  return doc;
}

test('how-to directory is navigable with or without category filtering', t=>{
  const doc=load(t,'/how-to/');
  for (const [label,count] of [['Run',15],['Automate',18],['Inspect',11],['All',44]]) {
    doc.querySelector('[data-filter="'+label+'"]').click();
    assert.equal(doc.querySelector('[aria-pressed=true]').textContent,label);
    assert.equal(doc.querySelectorAll('[data-category]:not([hidden])').length,count);
    assert.equal(doc.querySelector('[role=status]').textContent,count+' guides');
  }
});

test('search combines guide, skill and action names with the selected category',t=>{
  const doc=load(t,'/how-to/');
  const query=doc.querySelector('.task-search input');
  const update=value=>{
    query.value=value;
    query.dispatchEvent(new doc.defaultView.Event('input'));
    return [...doc.querySelectorAll('[data-category]:not([hidden])')].map(a=>a.pathname);
  };
  assert.ok(update('backup   factory.rollout').includes('/how-to/backup/'));
  for (const backend of ['PostgreSQL', 'MySQL', 'SQLite']) {
    assert.ok(update(backend).includes('/how-to/storage/'));
  }
  assert.ok(update('failover').includes('/how-to/pool/'));
  assert.ok(update('scheduled HTML').includes('/how-to/templates/'));
  assert.ok(update('factory-observability').includes('/how-to/targets/'));
  doc.querySelector('[data-filter=Run]').click();
  assert.deepEqual(update('backup'),['/how-to/restore-rehearsal/']);
  assert.deepEqual(update('backup factory.rollout'),[]);
  assert.equal(doc.querySelector('.no-guides').hidden,false);
  doc.querySelector('.no-guides button').click();
  assert.equal(doc.querySelectorAll('[data-category]:not([hidden])').length,44);
  assert.equal(query.value,'');
  assert.equal(doc.activeElement,query);
});

test('every handoff names the same skills, inputs and calls as the public index', t=>{
  const hub=load(t,'/how-to/');
  const tasks=JSON.parse(readFileSync('dist/how-to/tasks.json','utf8'));
  assert.equal(hub.querySelector('a[type="application/json"]').pathname,'/how-to/tasks.json');
  assert.deepEqual(Object.keys(tasks),Array.from(hub.querySelectorAll('[data-category]'),a=>a.pathname.split('/')[2]));
  for(const [name,task] of Object.entries(tasks)){
    const doc=load(t,'/how-to/'+name+'/');
    const brief=doc.querySelector('.agent-brief');
    assert.equal(task.guide,doc.URL);
    assert.equal(brief.querySelector('.index-link').pathname,'/how-to/tasks.json');
    for (const type of ['device','client']) {
      const path=(type==='device'?'trusted/':'')+'skills/'+task[type]+'/SKILL.md';
      assert.ok(brief.querySelector('a[href$="/main/'+path+'"]'));
      assert.equal(task[type+'_skill_url'],'https://raw.githubusercontent.com/rpgeeganage/useless_os/main/'+path);
    }
    assert.deepEqual(Array.from(brief.querySelectorAll('li code'),el=>el.textContent),task.actions);
    const copy=brief.querySelector('pre code').textContent;
    assert.ok(copy.toLowerCase().includes(task.inputs.toLowerCase()));
    assert.ok(copy.includes(task.instruction) && copy.includes(task.device) && copy.includes(task.client));
    assert.doesNotMatch(doc.body.textContent,/OWNER\/REPO|repos\/OWNER|\b[0-9a-f]{40}\b/i);
  }
});

test('each guide has real steps, check and stop conditions, and copies only visible commands',async t=>{
  const hub=load(t,'/how-to/');
  const homepage=readFileSync('dist/index.html','utf8');
  for (const card of hub.querySelectorAll('[data-category]')) {
    const doc=load(t,card.pathname);
    assert.ok(homepage.includes('href="'+card.pathname.slice(1)+'"'));
    assert.equal(doc.querySelector('h1').textContent,card.querySelector('h2').textContent+'.');
    assert.equal(doc.querySelectorAll('article section').length,3);
    assert.equal(doc.querySelectorAll('aside nav a').length,3);
    assert.ok(doc.querySelector('.check p') && doc.querySelector('.stop p'));
    assert.ok(doc.querySelectorAll('[data-copy]').length);
    let copied;
    doc.defaultView.navigator.clipboard={writeText:async text=>{copied=text;}};
    for(const button of doc.querySelectorAll('[data-copy]')){
      assert.equal(button.hidden,false);
      button.click();
      await new Promise(resolve=>setImmediate(resolve));
      assert.equal(copied,button.closest('.snippet').querySelector('pre').textContent);
      assert.equal(button.textContent,'Copied ✓');
    }
    if(card.pathname.endsWith('/github/')) {
      assert.match(doc.querySelector('#step-3').textContent,/trigger repository automation/);
      assert.doesNotMatch(doc.querySelector('#step-2 pre').textContent,/--draft/);
      assert.match(doc.querySelector('#step-3 pre').textContent,/--draft/);
      assert.match(doc.querySelector('#step-2').textContent,/--preflight/);
      assert.match(doc.querySelector('#step-2').textContent,/HTTP 404/);
      assert.match(doc.querySelector('#step-3 pre').textContent,/ISSUE:\?Set ISSUE/);
    }
  }
});

test('the local run links to each operational guide and explains the environment', t=>{
  const home = new JSDOM(readFileSync('dist/index.html','utf8'), {url: origin});
  t.after(()=>home.window.close());
  const panel = home.window.document.querySelector('#delivery');
  assert.match(panel.textContent,/one Docker engine/);
  assert.match(panel.textContent,/Scripted jobs/);
  assert.deepEqual(Array.from(panel.querySelectorAll('.run-card a'), link=>link.pathname),
    ['prepare','pool','quality','delivery'].map(slug=>'/how-to/'+slug+'/'));
  for (const button of panel.querySelectorAll('button[aria-controls]')) {
    assert.ok(panel.querySelector('#'+button.getAttribute('aria-controls')+' a'));
  }
});

test('each isolation option carries the same boundary from readiness through execution', t=>{
  const doc = load(t,'/isolation/');
  const options = doc.querySelectorAll('.routes button');
  assert.equal(options.length,5);
  for (const option of options) {
    option.click();
    const route = doc.querySelector('.boundary:not([hidden])');
    assert.equal(route.id,option.getAttribute('aria-controls'));
    const key = route.id.slice('route-'.length);
    const [inspect,job,status,probe,demo] = Array.from(route.querySelectorAll('pre code'),c=>c.textContent);
    assert.equal(JSON.parse(inspect.split(' sandbox ')[1]).isolation,key);
    assert.equal(JSON.parse(job.split(' check-box ')[1]).isolation,key);
    assert.equal(status,'do factory.status check-box');
    for(const command of [probe,demo]) assert.ok(command.includes('--isolation '+key));
  }
  assert.match(doc.querySelector('#route-gvisor').textContent,/runsc/);
  assert.match(doc.querySelector('#route-microvm').textContent,/independently/);
});

test('validation filters and evidence match the machine-readable tracker',t=>{
  const doc = load(t,'/validation/');
  const checks = JSON.parse(readFileSync('dist/validation/checks.json','utf8'));
  assert.equal(doc.querySelector('a[type="application/json"]').pathname,'/validation/checks.json');
  assert.equal(doc.querySelectorAll('.ledger article').length,checks.length);
  for(const [index,row] of doc.querySelectorAll('.ledger article').entries()) {
    const check = checks[index];
    assert.equal(row.querySelector('h3').textContent,check.name);
    assert.equal(row.dataset.state,check.status);
    assert.equal(row.querySelector('a')?.href ?? null, check.evidence?.url ?? null);
    assert.equal(row.querySelector('time')?.dateTime ?? null,check.checked);
    if(check.status==='Passed') assert.ok(check.checked && check.evidence);
  }
  for(const button of doc.querySelectorAll('.states button')) {
    button.click();
    const chosen=button.dataset.scope;
    const expected = checks.filter(c=>chosen==='All' || c.status===chosen || (chosen==='Open' && c.status!=='Passed'));
    assert.equal(doc.querySelectorAll('.ledger article:not([hidden])').length,expected.length);
    assert.equal(doc.querySelectorAll('.jump a:not([hidden])').length,new Set(expected.map(c=>c.group)).size);
  }
});
