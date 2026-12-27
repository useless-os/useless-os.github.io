import assert from 'node:assert/strict';
import {mkdirSync, readFileSync} from 'node:fs';

// The guide directory, individual tasks and both reference pages share navigation.
export function fieldHead(base, active) {
  const pages = [['how-to/', 'How-tos'], ['skills/', 'Skills'], ['isolation/', 'Isolation'],
                 ['validation/', 'Validation'], ['#docs', 'Docs']];
  return `<header class="wrap field-head"><a href="${base}" class="brand"><img src="${base}assets/logo-banner.svg" width="188" height="50" alt="Useless OS home"></a>
<nav aria-label="Main">${pages.map(([path,label])=>`<a href="${base}${path}"${active.startsWith(path)?` aria-current="${active===path?'page':'true'}"`:''}>${label}</a>`).join('')}</nav></header>`;
}

function matrix(source) {
  const sections = source.split(/^## /m).slice(1);
  return sections.flatMap(part=>{
    const [title,,header,rule,...lines] = part.trim().split('\n');
    if (!part.includes('\n|')) return [];
    assert.match(rule, /^\| (?:--- \| ?)+$/);
    const rows = lines.map(line=>{
      assert(line.startsWith('| ') && line.endsWith(' |'),line);
      const cells = line.slice(2,-2).split(' | ');
      assert(cells.every(Boolean) && cells.length === header.split(' | ').length,line);
      return cells;
    });
    assert(rows.length,title);
    return [{title,rows}];
  });
}

export function buildReferences({current,write,repo,escape,inline,styles}) {
  const files = [];
  const css = styles.slice(0,styles.indexOf('.head,.foot')) + readFileSync('how-to/style.css','utf8') +
              readFileSync('how-to/reference.css','utf8');
  const script = readFileSync('how-to/app.js','utf8') + '\n' + readFileSync('how-to/reference.js','utf8');
  function page(slug,title,headline,intro,art,links,body) {
    const where = slug+'/';
    const path = where+'index.html';
    mkdirSync('dist/'+where,{recursive:true});
    write(path,`<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · Useless OS</title>
<meta name="description" content="${escape(intro)}">
<meta property="og:title" content="${title} · Useless OS">
<meta property="og:description" content="${escape(intro)}">
<meta property="og:image" content="https://raw.githubusercontent.com/rpgeeganage/useless_os/main/docs/logo-banner.png">
<link rel="canonical" href="https://useless-os.github.io/${where}">
<link rel="icon" href="../assets/logo.svg" type="image/svg+xml">
<link rel="preload" as="font" type="font/woff2" crossorigin href="../assets/bricolage.woff2">
${inline('style',css.replaceAll('url("assets/','url("../assets/'))}</head>
<body><a class="skip" href="#main">Skip to content</a>
${fieldHead('../',where)}
<main id="main" class="wrap">
<section class="field-intro"><div>
<div class="eyebrow"><i class="marker"></i>${title} <span>· Experimental on main</span></div>
<h1>${headline}</h1><p>${escape(intro)}</p><div class="task-links">${links}</div></div>${art}</section>
${body}</main>
<footer class="wrap"><span>Useless OS · <a href="../LICENSE.txt">Non-commercial use</a></span><a href="https://github.com/rpgeeganage/useless_os/releases/latest">Latest release ↗</a></footer>
${inline('script',script)}</body></html>`);
    files.push(path);
  }

  const docs = repo+'docs/';
  const ledger = current('docs/VALIDATION.md');
  const groups = matrix(ledger);
  assert.deepEqual(groups.map(g=>g.title),['Onboarding and reliability','Runtime coverage','Live integrations','Physical hardware']);
  const checks = [];
  const statuses = ['Passed','Partial','Pending','In progress','Blocked','Failed'];
  const titleId = title=>title.toLowerCase().replaceAll(' ','-');
  const sections = groups.map(({title,rows})=>`<section class="ledger" id="${titleId(title)}">
    <h2>${escape(title)}</h2>
    ${rows.map(([name,status,date,criteria,proof])=>{
      assert(statuses.includes(status) && !checks.some(c=>c.name===name),name);
      const checked = date==='—'?null:date;
      if (checked) assert.equal(new Date(checked).toISOString().slice(0,10),date);
      if (['Passed','Failed','Blocked'].includes(status)) assert(checked,name);
      let evidence = null;
      if (proof!=='—') {
        const match = proof.match(/^\[([^\]]+)\]\(([\w/-]+\.(?:md|json))\)$/);
        assert(match,proof);
        const [,label,path] = match;
        current('docs/'+path);
        evidence = {label,url:docs+path};
      }
      if (['Partial','Passed','Failed','Blocked'].includes(status)) assert(evidence,name);
      checks.push({name,group:title,status,checked,criteria,evidence});
      return `<article data-state="${status}"><div><span class="badge">${status}</span>${checked?`<time datetime="${date}">${date}</time>`:''}</div>
        <div><h3>${escape(name)}</h3><p>${escape(criteria)}</p></div>
        ${evidence?`<a href="${evidence.url}">${escape(evidence.label)} ↗</a>`:''}</article>`;
    }).join('')}</section>`).join('');
  const count = status=>checks.filter(c=>c.status===status).length;
  const total = checks.length;
  const summary = `<div class="score"><div class="eyebrow">Recorded checks <strong>${total}</strong></div>
    ${statuses.filter(count).map(state=>`<div data-state="${state}"><span class="badge">${state}</span><b>${count(state)}</b></div>`).join('')}</div>`;
  const controls = `<nav aria-label="Check groups" class="jump">${groups.map(({title})=>`<a href="#${titleId(title)}">${escape(title)} ↓</a>`).join('')}</nav>
    <div class="states" hidden role="group" aria-label="Filter checks">${['All','Open',...statuses.filter(count)].map(state=>`<button type="button" data-scope="${state}" aria-pressed="${state==='All'}">${state}</button>`).join('')}<span role="status">${total} checks</span></div>`;
  page('validation','Live and physical validation','What’s been <em>tested?</em>',ledger.split('\n\n')[1],
    summary,`<a class="button" href="${docs}VALIDATION.md#run-the-suite">Run the suite ↗</a><a href="checks.json" type="application/json">Checks · JSON</a>`,
    controls+sections+`<div class="notes"><h2>Record a result</h2>
      <p>Open checks include partial results. A date marks the day of the test in UTC. Earlier trials without a recorded date stay partial. A scripted run can pass while independent onboarding remains open.</p>
      <p>Update the <a href="${docs}VALIDATION.md#record-a-result">main repository tracker ↗</a> with the environment, outcome, cleanup and a sanitized report. This page and the JSON index use the same reviewed tables.</p>
      <a href="../isolation/">What each isolation option covers →</a></div>`);
  write('validation/checks.json',JSON.stringify(checks,null,2)+'\n');
  files.push('validation/checks.json');

  const architecture = current('docs/ISOLATION.md');
  const [{rows}] = matrix(architecture);
  assert.deepEqual(rows.map(([key])=>key),['managed','container','gateway','gvisor','microvm']);
  const examples = [...architecture.matchAll(/\x60{3}(text|sh)\n([^\x60]+)\n\x60{3}/g)];
  assert.equal(examples.length,2);
  const snippet = (caption,code)=>`<div class="snippet"><div><span>${caption}</span><button type="button" data-copy hidden aria-live="polite">Copy</button></div><pre tabindex="0"><code>${escape(code)}</code></pre></div>`;
  const labels = ['Device default','Container','Gateway','gVisor','MicroVM'];
  const selector = `<div class="routes" hidden role="group" aria-label="Choose isolation">${rows.map(([key],i)=>`<button type="button" aria-controls="route-${key}" aria-pressed="${i===0}">${labels[i]}</button>`).join('')}</div>`;
  const routes = rows.map(([key,backend,workload,limit])=>{
    const [inspect,run,poll] = examples[0][2].replaceAll('container',key).split('\n');
    const [check,demo] = examples[1][2].replaceAll('container',key).split('\n');
    assert(inspect.includes('factory.onboard') && run.includes('sandbox.run') && poll.includes('factory.status'));
    const tested = {container:'Local Docker on Apple silicon',gateway:'OpenShell gateway',gvisor:'gVisor runtime',microvm:'Kata microVM'}[key];
    const record = tested && checks.find(c=>c.name===tested);
    if (tested) assert(record,tested);
    const state = record ? `<p data-state="${record.status}"><span class="badge">${record.status}</span> ${escape(tested)}</p>` : '';
    return `<article class="boundary" id="route-${key}">
      <div class="boundary-intro"><div class="eyebrow">Request <code>"isolation":"${key}"</code></div>
      <h2>${escape(backend)}</h2><p>${escape(workload)}</p><p class="caution">${escape(limit)}</p>
      ${state}<a href="../validation/#runtime-coverage">Check runtime evidence →</a></div>
      <div class="request"><h3>Ask as a resident agent</h3><p>Send one turn at a time. Continue only on readiness with the expected backend. Use a fresh job name.</p>
      ${snippet('1 · Check access',inspect)}${snippet('2 · Run once',run)}${snippet('3 · Read status',poll)}
      <details><summary>Use a paired client instead</summary><p>From a reviewed checkout with a verified profile, check access before running the example. Use the same route for both steps.</p>
      ${snippet('Check access',check)}${snippet('Run and verify',demo)}</details></div>
    </article>`;
  }).join('');
  page('isolation','Sandbox isolation','Where does your <em>code run?</em>',architecture.split('\n\n')[1],
    '<div class="book-art isolation-art"><img src="../assets/test-box.svg" alt=""></div>',
    `<a class="button" href="#choose">Choose a boundary ↓</a><a href="../how-to/isolation/">Test isolation →</a>`,
    `<div id="choose">${selector}${routes}</div><section class="notes"><h2>After the job</h2>
    <p>${escape(architecture.split('\n\n').find(s=>s.startsWith('Use a fresh name'))).replace(/\x60([^\x60]+)\x60/g,'<code>$1</code>')}</p>
    <p>${escape(architecture.split('\n\n').find(s=>s.startsWith('Useless OS runs on Linux')))}</p>
    <p>${escape(architecture.split('\n\n').find(s=>s.startsWith('Keep the Kata adapter')))} <a href="${docs}ISOLATION.md#direct-firecracker-evaluation">Read the Firecracker evaluation ↗</a></p>
    <a href="${docs}ISOLATION.md#how-routing-works">How the device selects a runtime ↗</a> · <a href="../how-to/runtime/">Prepare a runtime →</a></section>`);
  return files;
}
