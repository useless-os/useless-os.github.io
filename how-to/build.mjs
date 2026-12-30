import {nativeRoutes,nativeChapter} from './native.mjs';
import {briefFor,briefSpec} from '../agents/brief.mjs';
import {goals,examples,sandboxTopics} from '../agents/sandbox.mjs';
import {taskFiles, scopeHint} from '../agents/catalog.mjs';
import {siteHeader, siteFooter} from '../navigation.mjs';
import assert from 'node:assert/strict';
import {mkdirSync, readFileSync} from 'node:fs';

// Keep URL slugs stable. All instructions and copyable examples live in the product docs.
const routes = [
  ['first-run', 'Verify your first job', 'Run', 'rocket', 'factory.onboard', 'New agent', '42'],
  ['sandbox', 'Run code in a sandbox', 'Run', 'terminal', 'sandbox.run', 'Your code', 'Verified output'],
  ['solve', 'Generate a tested worker', 'Run', 'idea', 'factory.solve', 'Goal + tests', 'Worker'],
  ['runtime', 'Connect a runtime', 'Run', 'chip', 'sandbox.status', 'Device', 'Runtime'],
  ['prepare', 'Inspect a repository before building', 'Run', 'lens', 'factory.prepare', 'Repository', 'Build plan'],
  ['templates', 'Start from an application template', 'Run', 'toolbox', 'factory.prepare', 'Starter', 'Owner review'],
  ['build', 'Build a project offline', 'Run', 'gears', 'factory.submit', '5 builders', 'Build + test'],
  ['repair', 'Repair a refund bug', 'Run', 'toolbox', 'factory.execute', '50 − 8', '42'],
  ['program', 'Run a factory program', 'Automate', 'gears', 'factory.objective', 'One goal', 'Verified set'],
  ['rollout', 'Check and advance a release', 'Automate', 'rocket', 'factory.rollout', 'Canary', 'Healthy release'],
  ['service', 'Run a stateful service', 'Automate', 'terminal', 'factory.rollout', 'Stable release', 'Saved state'],
  ['backup', 'Verify a service backup', 'Automate', 'disk', 'factory.rollout', 'Saved records', 'Signed copy'],
  ['maintenance', 'Monitor and recover a program', 'Automate', 'lens', 'factory.schedule', 'Paused timer', 'Recovery'],
  ['model', 'Delegate a fix to a local model', 'Automate', 'chip', 'A2A', '3 roles', '1 local model'],
  ['quality', 'Guard a change with regression tests', 'Automate', 'toolbox', 'factory.execute', 'Examples', 'Test suite'],
  ['pool', 'Schedule work across devices', 'Automate', 'chip', 'factory.jobs', 'Queue', 'One owner'],
  ['delivery', 'Promote and roll back a worker', 'Automate', 'rocket', 'sandbox.run', 'Signed code', 'Health check'],
  ['roles', 'Add a reviewer role', 'Automate', 'paw', 'factory.plan', 'SKILL.md', 'Reviewer'],
  ['github', 'Turn an issue into a draft', 'Automate', 'path', 'factory.publish', 'Issue', 'Draft PR'],
  ['incidents', 'Turn an alert into a proposal', 'Automate', 'idea', 'factory.event', 'Alert', 'Proposal only'],
  ['evidence', 'Inspect the signed patch', 'Inspect', 'lens', 'factory.artifacts', 'Patch', 'Signed evidence'],
  ['recovery', 'Recover an interrupted job', 'Inspect', 'disk', 'factory.resume', 'Saved change', 'Fresh checks'],
  ['metrics', 'Export factory metrics', 'Inspect', 'lens', 'factory.metrics', 'Scoped jobs', 'Gauges'],
  ['targets', 'Check service targets', 'Inspect', 'lens', 'factory.metrics', 'Samples', 'Alert'],
  ['observability', 'Follow a job across stages', 'Inspect', 'book', 'factory.monitor', 'Job', 'Logs + traces'],
  ['isolation', 'Check sandbox isolation', 'Inspect', 'home', 'sandbox.status', 'Two workers', 'Clean start'],
  ['application', 'Create an application from a requirement', 'Run', 'idea', 'factory.objective', 'Requirement', 'Tested project'],
  ['planning', 'Preview and cancel an objective', 'Automate', 'path', 'factory.negotiate', 'Constraints', 'Execution plan'],
  ['storage', 'Choose a service database', 'Automate', 'disk', 'factory.negotiate', 'Service', 'Database'],
  ['transfer', 'Move a verified application', 'Automate', 'rocket', 'factory.artifacts', 'Signed package', 'Fresh checks'],
  ...nativeRoutes
];
const slug = title => title.toLowerCase().replaceAll(' ', '-');
const number = n => String(n).padStart(2, '0');
const arrow = '<span aria-hidden="true">→</span>';

export function buildHowTos({current, write, repo, escape, inline, styles, navigation}) {
  const path = 'docs/FACTORY_HOWTOS.md';
  const [, ...chapters] = current(path).trim().split(/^## /m);
  assert.equal(chapters.length, routes.length, 'Review how-to routes');
  const actions = current('src/factory.rs');
  const tasks = JSON.parse(current('src/factory/tasks.json'));
  for (const file of ['role.py','reviewer.md','issue.py','events.py','submit.py','isolation.py','onboard.py','regression.py','pool.py','project.py','release.py','program.py','metrics.py','scaffold.py','health.py','application.py','provision.py','maintenance.py']) {
    current('examples/factory/'+file);
  }
  current('examples/verify_factory.rs');
  assert.deepEqual(Object.keys(tasks), routes.map(([url])=>url), 'Review the agent task index');
  const policies = ['trusted','image'].map(dir=>JSON.parse(current(dir+'/policy.json')).actions);
  const dispatcher = current('src/factory/jobs/native.rs');
  current('examples/factory/native.py');
  const guides = chapters.map((chapter,i) => {
    const [url, expected, category, icon, method, from, to] = routes[i];
    const [heading,...originalSteps] = chapter.trim().split(/^### /m);
    const [title, summary] = heading.trim().split('\n\n');
    const {intro,steps,workflow} = ['workflow','verification'].includes(tasks[url].onboard_scope)
      ? nativeChapter(chapter,tasks[url],url,dispatcher) : {intro:summary,steps:originalSteps};
    assert.equal(title, expected);
    const task = tasks[url];
    assert.equal(task.title,title);
    assert(task.inputs && task.instruction && task.actions.length);
    for (const method of task.actions) {
      assert(actions.includes('"'+method+'"') && policies.every(list=>list.includes(method)),method);
    }
    for (const [base,skill] of [['skills',task.client],['trusted/skills',task.device]]) {
      assert(/^[a-z0-9-]+$/.test(skill));
      assert(current(`${base}/${skill}/SKILL.md`).startsWith(`---\nname: ${skill}\n`),skill);
    }
    assert.equal(steps.length,3);
    assert(!method.includes('.') || actions.includes('"' + method + '"'), method);
    for (const [, file] of chapter.matchAll(/\b((?:examples\/factory|scripts)\/[\w-]+\.(?:py|yaml))\b/g)) current(file);
    for (const [, action] of chapter.matchAll(/\b((?:factory|sandbox)\.[a-z]+)\b/g)) {
      if (['factory.yaml','factory.native','factory.issue','factory.events','factory.isolation','factory.role','factory.regression','factory.pool','factory.project','factory.release','factory.program','factory.scaffold','factory.health','factory.application','factory.provision','factory.maintenance'].includes(action)) continue;
      assert(actions.includes('"'+action+'"'), 'Unknown guide action ' + action);
    }
    return {url, task, title, intro, i, steps, workflow, category, icon, method, from, to};
  });
  const topics = guide => [guide.url,guide.task.client,guide.task.device,...guide.task.actions,
    sandboxTopics(guide.url),guide.task.inputs,guide.task.instruction,guide.steps.join(' ').replace(/\x60{3}[\s\S]*?\x60{3}/g,'')].join(' ').replace(/\s+/g,' ');
  const index = taskFiles(guides,repo,path,write);
  const files = [];
  const css = readFileSync('how-to/style.css','utf8');
  const script = briefFor.toString() + '\n' + navigation + '\n' + readFileSync('how-to/app.js','utf8');
  const icon = (prefix,id) => `<svg aria-hidden="true" viewBox="0 0 44 40"><use href="${prefix}assets/menu.svg#${id}"/></svg>`;
  function render(guide) {
    const base = guide ? '../../' : '../';
    const where = guide ? 'how-to/' + guide.url + '/' : 'how-to/';
    const title = guide?.title ?? 'Software factory how-tos';
    const intro = guide?.intro ?? 'Give a resident or paired agent a task. Each guide names the skills, inputs and API calls it needs, with checks for the result and cleanup.';
    const words = text => escape(text).replace(/\x60([^\x60]+)\x60|\[([^\]]+)\]\(([^)]+)\)/g, (_,code,label,link) => {
      if (code) return '<code>'+code+'</code>';
      if (link.startsWith('#')) {
        const target = guides.find(g => slug(g.title) === link.slice(1));
        assert(target, link);
        return `<a href="../${target.url}/">${label}</a>`;
      }
      assert(/^(?:\.\.\/(?:scripts|examples\/factory)\/)?[\w.-]+\.(?:md|py|yaml)(?:#[\w-]+)?$/.test(link),link);
      const href = new URL(link,repo + path);
      assert(href.href.startsWith(repo));
      return `<a href="${href}">${label} ↗</a>`;
    });
    function block(source) {
      const code = source.match(/^\x60{3}(sh|text|yaml|json)\n([\s\S]+)\n\x60{3}$/);
      if (code) {
        const caption = {text:'Resident agent',sh:'Terminal',yaml:'Pipeline YAML',json:'JSON'}[code[1]];
        return `<div class="snippet"><div><span>${caption}</span><button type="button" aria-live="polite" hidden data-copy>Copy</button></div><pre tabindex="0"><code>${escape(code[2])}</code></pre></div>`;
      }
      if (source.startsWith('> ')) {
        const ok = source.startsWith('> Check');
        assert(ok || source.startsWith('> Stop'));
        return `<div class="verdict ${ok?'check':'stop'}"><strong>${ok?'What to verify':'When to stop'}</strong><p>${words(source.slice(2))}</p></div>`;
      }
      assert(!source.includes('\x60\x60\x60') && !source.includes('\n'),source);
      return `<p>${words(source)}</p>`;
    }
    const heading = guide ? title.replace(/(a requirement|an objective|a service database|a verified application|an application template|a service backup|service targets|a stateful service|recover a program|factory metrics|a factory program|a release|before building|regression tests|across devices|a worker|first job|tested worker|a sandbox|a runtime|reviewer role|project offline|refund bug|a local model|a draft|a proposal|signed patch|interrupted job|across stages|isolation|privately|a private check|a private pull request|from an issue|a dependency fix|review eligibility|a blinded study|and costs|host evidence|a rollout|end to end|a verifier restore|device continuity|infrastructure plan)$/,'<em>$1.</em>') : 'What do you want<br>to <em>get done?</em>';
    const art = guide ? `<div class="sample-card">
      <div><span>Example</span><code>${guide.method}</code></div>
      <div class="drawing">${icon(base,guide.icon)}<svg class="trail" aria-hidden="true" viewBox="0 0 92 45"><path d="M3 29C9 6 56 3 49 24S21 22 40 14Q63 4 87 30m-2-16 2 16-17 2"/></svg><img src="${base}assets/test-box.svg" alt=""></div>
      <div class="labels"><b>${guide.from}</b><b>${guide.to}</b></div></div>` :
      `<div class="book-art"><img src="${base}assets/field-book.svg" width="480" height="284" alt=""></div>`;
    const hero = `<section class="field-intro"><div>
      <div class="eyebrow"><i class="marker"></i>${guide?`<a href="../">How-tos</a> / ${number(guide.i+1)}`:'Agent software factory'} · Experimental on main</div>
      <h1>${heading}</h1><p>${escape(intro)}</p>
      ${guide?'':`<div class="task-links"><a class="button primary" href="first-run/">Verify your first job ${arrow}</a><a href="tasks.json" type="application/json">Agent task index · JSON</a></div>`}
      </div>${art}</section>`;
    function listing() {
      const filters=['All','Run','Automate','Inspect'];
      return `<div class="filters" hidden role="group" aria-label="Filter guides">${filters.map(f=>`<button type="button" data-filter="${f}" aria-pressed="${f==='All'}">${f}</button>`).join('')}<label class="task-search"><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10" cy="10" r="6.75"/><path d="m15 15 6 6"/></svg><input type="search" autocomplete="off" aria-label="Find guides by task, skill or API" placeholder="Find a task, skill or API"></label><span role="status">${guides.length} guides</span></div>
        <p hidden class="no-guides">No guides match. Try another word or <button type="button">clear the filters</button>.</p>
        <div class="guide-grid">${guides.map(g=>`<a href="${g.url}/" data-task-id="${g.url}" data-category="${g.category}" data-topics="${escape(topics(g))}">
        <div>${icon(base,g.icon)}<span>${g.method}</span>${arrow}</div><h2>${g.title}</h2>
        <p>${escape(g.intro)}</p></a>`).join('')}</div>`;
    }
    function brief({task}) {
      const {client,device,actions}=task;
      const spec = id => briefSpec(guide.url,index[guide.url],scopeHint(task.onboard_scope),id,goals[id]);
      const primary = spec();
      const request = briefFor(primary,false).text;
      const variants = (index[guide.url].sandbox_goals || []).map(id=>spec(id));
      const samples = guide.url==='sandbox' ? Object.keys(examples) : [];
      return `<section class="agent-brief" aria-labelledby="brief-title" data-spec="${escape(JSON.stringify(primary))}" data-goals="${escape(JSON.stringify(variants))}" data-samples="${samples.join(' ')}">
        <div class="brief-meta"><div class="eyebrow"><i class="marker"></i>Agent handoff</div>
          <h2 id="brief-title">Give your agent <br>the task.</h2>
          <dl><dt>Client skill</dt><dd><a href="${repo}skills/${client}/SKILL.md">${client} ↗</a></dd>
          <dt>Device skill</dt><dd><a href="${repo}trusted/skills/${device}/SKILL.md">${device} ↗</a></dd></dl>
          <div class="task-formats"><a href="task.json" type="application/json">Task JSON</a><a href="index.md" type="text/markdown">Markdown</a><a class="index-link" href="../tasks.json" type="application/json">All tasks</a>${index[guide.url].sandbox_goals ? `<a href="../../agents/#sandbox">Sandbox briefs</a>` : ''}</div>
        </div>
        <div class="brief-content">
          <div class="snippet"><div><span>Agent instructions</span><button type="button" aria-live="polite" hidden data-copy>Copy task</button></div>
          <pre tabindex="0"><code>${escape(request)}</code></pre></div>
          <ul aria-label="Required actions">${actions.map(a=>`<li><code>${escape(a)}</code></li>`).join('')}</ul>
        </div>
      </section>`;
    }
    function article(g) {
      const steps=g.steps.map(s=>s.trim().split('\n\n'));
      const next=guides[(g.i+1)%guides.length];
      return `${brief(g)}<div class="walk"><aside><h2>On this page</h2>
        <nav aria-label="Steps">${steps.map(([name],i)=>`<a href="#step-${i+1}"><span>${number(i+1)}</span>${escape(name)}</a>`).join('')}</nav>
        <details open><summary>Before you start</summary><p>Run terminal commands from the <a href="${repo.replace('blob/main/','tree/main/')}">main checkout</a>. Use <code>USELESS_OS_PROFILE</code> for one paired identity or a private <code>USELESS_OS_TOKEN_FILE</code> with an HTTPS or loopback <code>USELESS_OS_URL</code>. ${g.url==='first-run'?'If you have no profile, start with the pairing request in step one.':`Run <a href="${repo}skills/factory-preflight/SKILL.md">preflight</a> first.`} Local trials are optional on a prepared device. Only an authorized maintainer can change device settings.</p></details>
        <a class="source" href="${repo}${path}#${slug(g.title)}">Read on GitHub ↗</a></aside>
        <article>${steps.map(([name,...blocks],i)=>`<section id="step-${i+1}"><h2><span>${number(i+1)}</span>${escape(name)}</h2>${blocks.map(block).join('')}</section>`).join('')}</article></div>
        <div class="next-guide"><a href="../">← All how-tos</a><a href="../${next.url}/"><small>Next guide</small>${next.title} ${arrow}</a></div>`;
    }
    const page = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · Useless OS</title>
<meta name="description" content="${escape(intro)}">
<meta property="og:title" content="${title} · Useless OS">
<meta property="og:description" content="${escape(intro)}">
<meta property="og:image" content="https://raw.githubusercontent.com/rpgeeganage/useless_os/main/docs/logo-banner.png">
<link rel="canonical" href="https://useless-os.github.io/${where}">
<link rel="icon" href="${base}assets/logo.svg" type="image/svg+xml">
<link rel="preload" as="font" type="font/woff2" crossorigin href="${base}assets/bricolage.woff2">
${inline('style',(styles + css).replaceAll('url("assets/',`url("${base}assets/`))}</head>
<body><a class="skip" href="#main">Skip to content</a>
${siteHeader(base,where)}
<main id="main" class="wrap">${hero}${guide?article(guide):listing()}</main>
${siteFooter(base)}
${inline('script',script)}</body></html>`;
    mkdirSync('dist/'+where,{recursive:true});
    write(where+'index.html',page);
    files.push(where+'index.html');
  }
  render();
  guides.forEach(render);
  write('how-to/tasks.json',JSON.stringify(index,null,2)+'\n');
  const links = guides.map(g => `      <a hidden data-extra data-task-id="${g.url}" data-search="how-to ${g.method} ${escape(topics(g))}" href="how-to/${g.url}/">${g.title} <span>→</span></a>`);
  return {index,files,links,count:guides.length};
}
