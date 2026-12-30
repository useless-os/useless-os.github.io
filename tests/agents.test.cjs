const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {JSDOM} = require('jsdom');
const Ajv = require('ajv/dist/2020');
const site = 'https://useless-os.github.io/';
const read = url => {
  const address = new URL(url,site);
  assert.equal(address.origin, new URL(site).origin);
  return readFileSync('dist'+address.pathname+(address.pathname.endsWith('/')?'index.html':''),'utf8');
};
const json = url=>JSON.parse(read(url));
const html = path=>new JSDOM(read(path),{url:new URL(path,site).href,runScripts:'outside-only'});
const directory = json('agents/index.json');
const tasks = json(directory.task_index_url);

test('an agent can start from HTML or llms.txt without running JavaScript',()=>{
  const xml = new JSDOM(read('sitemap.xml'),{contentType:'application/xml'});
  const urls = Array.from(xml.window.document.querySelectorAll('loc'),l=>l.textContent);
  xml.window.close();
  assert.equal(new Set(urls).size, Object.keys(tasks).length+7);
  assert.ok(read('robots.txt').includes('Sitemap: '+site+'sitemap.xml'));
  assert.ok(urls.includes(site) && urls.includes(directory.handoff_url) && !urls.some(url=>url.includes('/console/')));
  for(const url of urls){
    const prefix=Buffer.from(read(url)).subarray(0,2048).toString();
    assert.ok(prefix.includes(directory.start_url) && prefix.includes(site+'agents/index.json'),url);
    const dom=html(url);
    const doc=dom.window.document;
    assert.equal(doc.querySelector('link[rel=describedby][type="application/json"]').href,site+'agents/index.json');
    assert.equal(doc.querySelector('link[rel=help][type="text/plain"]').href,directory.markdown_index_url);
    assert.equal(doc.querySelector('link[rel=help][type="text/markdown"]').href,directory.start_url);
    assert.equal(doc.querySelector('link[rel=canonical]').href,url);
    assert.ok([...doc.querySelectorAll('footer a')].some(a=>a.href===directory.handoff_url));
    dom.window.close();
  }
  const list=read(directory.markdown_index_url);
  assert.match(list,/^# Useless OS\n\n> /);
  for(const key of ['task_index_url','skills_url','validation_url','docs_url','setup_skill_url','task_schema_url']){
    assert.ok(list.includes('('+directory[key]+')'));
    assert.ok(read(directory[key]).length);
  }
  assert.match(read(directory.setup_skill_url),/^---\nname: useless-os\n/);
  assert.doesNotMatch(read(directory.setup_skill_url),/\]\((?!https:\/\/)/);
  assert.equal(directory.read_only,true);
  assert.equal(directory.device.discovery,'GET /a2c/tools');
  assert.equal(directory.first_job_url,tasks['first-run'].task_url);
  const start = read(directory.start_url);
  const homepage=html('/');
  const hero=homepage.window.document.querySelector('.hero');
  const showcase=homepage.window.document.querySelector('.view-links .agent-view');
  assert.equal(showcase.href,directory.handoff_url);
  assert.equal(showcase.textContent.trim(),'Agent view');
  assert.equal(showcase.nextElementSibling.className,'github');
  assert.equal(hero.querySelector('.actions .agent-view'),null);
  assert.equal(hero.querySelector('a[href="agents/#how-to-use"]').href,directory.handoff_url+'#how-to-use');
  assert.equal(hero.querySelector('a[href="#demo"]').hash,'#demo');
  assert.equal(hero.querySelector('a[href="how-to/"]').href,site+'how-to/');
  homepage.window.close();
  assert.ok(read('/').includes('href="agents/start.md"'));
  assert.ok(list.includes('('+directory.start_url+')'));
  assert.match(start,/unfilled placeholder/);
  assert.match(start,/Use Useless OS to run/);
  assert.match(start,/latest release predates/i);
  assert.match(start,/mode=check/);
  assert.match(start,/ask what result they want/);
  assert.match(start,/continue without asking/);
  assert.match(directory.decisions.missing_goal,/Never assume/);
  assert.match(directory.decisions.check_only,/without submitting/);
  assert.match(directory.decisions.pending,/Reconnect/);
  assert.match(directory.decisions.blocked,/Stop/);
  for (const [,url] of start.matchAll(/\]\((https:\/\/useless-os\.github\.io\/[^)]+)\)/g)) assert.ok(read(url).length);
  assert.match(directory.device.origin,/Never use the website origin/);
  assert.deepEqual(directory.tasks.map(row=>row.task),Object.keys(tasks));
  assert.doesNotMatch(read('console/index.html'),/agents\/index\.json|modelContext|registerTool/);
});

test('task JSON, Markdown, skill metadata and rendered checks agree for every guide',()=>{
  const schema = json(directory.task_schema_url);
  const ajv = new Ajv({formats:{uri:/^https:\/\/[^\s]+$/}});
  const validate = ajv.compile(schema);
  const skills = json(directory.skills_url);
  const catalog = html('/skills/');
  const links = Array.from(catalog.window.document.querySelectorAll('.recipes a'),a=>a.href);
  assert.deepEqual(skills.map(s=>s.source_url),links);
  assert.equal(new Set(skills.map(s=>s.name)).size,links.length);
  catalog.window.close();
  assert.ok(json(directory.docs_url).some(d=>d.raw_url.endsWith('/docs/AGENT_SETUP.md')));
  for (const {task,title,task_url} of directory.tasks) {
    const row = json(task_url);
    assert.ok(validate(row),task+': '+ajv.errorsText(validate.errors));
    assert.equal(row.task,task);
    assert.equal(row.start_url,directory.start_url);
    assert.equal(row.title,title);
    for (const [field,value] of Object.entries(tasks[task])) assert.deepEqual(row[field],value);
    const gate = row.preflight;
    assert.equal(gate.target,task);
    assert.equal(gate.require.task,task);
    const options = ajv.compile(gate.options_schema);
    const sample = {workflow:{ref:'sample'},verification:{verification:'change-17',version:'v3',isolation:'container'},
      caller:{},runtime:{isolation:'container'},pipeline:{pipeline:'example'},
      incident:{pipeline:'example',event:'alert'},program:{program:'example',isolation:'container'}}[row.onboard_scope];
    assert.ok(options(sample),task);
    for(const invalid of [{...sample,token:'never'}, {...sample,isolation:'native'}, {...sample,program:'a',pipeline:'b'}]) {
      assert.equal(options(invalid),false,task);
    }
    if(task==='sandbox'){
      assert.ok(options({language:'rust',session:true,candidates:['gvisor','container'],min_free_mib:512}));
      assert.equal(options({language:'shell'}),false);
      assert.equal(options({isolation:'microvm',candidates:['container']}),false);
      assert.equal(options({candidates:['managed']}),false);
      assert.equal(options({candidates:['gvisor','gvisor']}),false);
      assert.equal(options({min_ram_mib:-1}),false);
    }
    assert.equal(options({...sample,test_only:true}),task==='build');
    if (row.onboard_scope==='program') assert.equal(options({isolation:'container'}),false);
    if (row.onboard_scope==='caller') assert.equal(options({isolation:'container'}),false);
    for (const group of ['client','device']) {
      const skill = skills.find(s=>s.name===row[group]);
      assert.equal(skill.group,group);
      assert.equal(skill.raw_url,row[group+'_skill_url']);
    }
    const dom=html(row.guide);
    const doc=dom.window.document;
    assert.equal(doc.querySelector('link[rel=alternate][type="application/json"]').href,task_url);
    assert.equal(doc.querySelector('link[rel=alternate][type="text/markdown"]').href,row.markdown_url);
    const text=doc.querySelector('.agent-brief pre code').textContent;
    for (const requirement of [task_url,row.inputs,row.instruction,row.verify,row.stop,row.client,row.device,...row.actions]) {
      assert.ok(text.includes(requirement),task+' guide missing '+requirement);
    }
    assert.ok(read(row.markdown_url).includes(row.instruction),task+' missing Markdown instruction');
    const markdown=read(row.markdown_url);
    assert.ok(read('llms.txt').includes('('+row.markdown_url+')'));
    assert.ok(markdown.startsWith('# '+title+'\n'));
    assert.doesNotMatch(markdown,/\]\((?!https:\/\/)/);
    assert.equal(row.verify,doc.querySelector('.check p').textContent.replaceAll(' ↗',''));
    assert.equal(row.stop,doc.querySelector('.stop p').textContent.replaceAll(' ↗',''));
    for (const step of row.steps) assert.ok(markdown.includes('## '+step));
    for (const example of doc.querySelectorAll('article pre code')) {
      assert.ok(markdown.includes(example.textContent),task+' example changed');
    }
    for (const [,url] of markdown.matchAll(/\]\((https:\/\/useless-os\.github\.io\/[^)]+)\)/g)) assert.ok(read(url).length);
    dom.window.close();
  }
});

test('handoff picker distinguishes a goal from an access check and changes every format together',async t=>{
  const dom=html(directory.handoff_url);
  t.after(()=>dom.window.close());
  const {document:doc, navigator}=dom.window;
  assert.equal(doc.querySelector('#task-url').textContent,directory.start_url);
  assert.ok(doc.querySelector('[data-copy]').hidden);
  let copied;
  navigator.clipboard={writeText:async text=>{copied=text}};
  dom.window.eval(doc.querySelector('script').textContent);
  const picker=doc.querySelector('#task');
  assert.equal(picker.querySelectorAll('[data-task-id]').length,Object.keys(tasks).length);
  assert.equal(picker.querySelectorAll('[data-goal]').length,directory.sandbox_goals.length+1);
  assert.equal(picker.options.length,Object.keys(tasks).length+directory.sandbox_goals.length+2);
  const copy=async()=>{
    doc.querySelector('[data-copy]').click();
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(copied,doc.querySelector('#request').textContent);
  };
  assert.equal(picker.value,'');
  doc.querySelector('[aria-controls=paired]').click();
  await copy();
  assert.ok(copied.includes(directory.start_url) && copied.includes('Use my current goal'));
  assert.match(copied,/Complete the authorized work/);
  for(const [name,row] of Object.entries(tasks)) {
    picker.value=name;
    picker.dispatchEvent(new dom.window.Event('change',{bubbles:true}));
    assert.equal(doc.querySelector('#inputs').textContent,row.inputs);
    doc.querySelector('input[value=complete]').click();
    assert.equal(doc.querySelector('#guide').href,row.guide);
    assert.equal(doc.querySelector('#json').href,row.task_url);
    assert.equal(doc.querySelector('#md').href,row.markdown_url);
    doc.querySelector('input[value=complete]').click();
    await copy();
    assert.match(copied,/Complete the authorized work/);
    assert.ok(copied.includes(row.title) && copied.includes(row.task_url));
    assert.ok(copied.includes(row.inputs) && copied.includes('[describe the result'));
    const guide=html(row.guide);
    assert.equal(guide.window.document.querySelector('.agent-brief pre code').textContent,copied,name);
    guide.window.close();
    doc.querySelector('input[value=check]').click();
    assert.equal(doc.querySelector('#guide').href,row.guide+'?mode=check');
    await copy();
    assert.doesNotMatch(copied,/Complete the authorized work/);
    assert.ok(copied.includes(row.title) && copied.includes(row.task_url));
    assert.match(copied,/without submitting work/);
  }
});

test('private verification keeps the selected caller task and the check-only boundary across views',()=>{
  const proof=json(directory.verification_url);
  assert.equal(proof.goal,directory.verification_goal.id);
  assert.equal(proof.preflight.target,'private-check');
  assert.equal(proof.preflight.read_only,true);
  assert.equal(proof.resume.resubmit,false);
  assert.deepEqual(Object.keys(JSON.parse(proof.submit.text)).sort(),['isolation','verification','version']);
  assert.ok(read(directory.verification_guide_url).includes(proof.briefs.check));
  assert.ok(read(directory.start_url).includes(directory.verification_guide_url));
  for (const mode of ['check','run']) {
    const query='?goal=check-fix'+(mode==='check'?'&mode=check':'');
    const human=html('/'+query+'#verification');
    const agent=html('/agents/'+query+'#brief');
    try {
      for (const dom of [human,agent]) {
        const doc=dom.window.document;
        dom.window.eval(doc.querySelector('script').textContent);
        assert.equal(doc.querySelector('#verification-brief').textContent,proof.briefs.check);
      }
      const doc=agent.window.document;
      assert.equal(doc.querySelector('#request').textContent,proof.briefs[mode]);
      assert.equal(doc.querySelector('#json').href,proof.url);
      assert.equal(doc.querySelector('#md').href,proof.markdown_url);
      assert.equal(doc.querySelector('.human-view').href,site+query+'#verification');
      assert.equal(human.window.document.querySelector('.agent-view').href,site+'agents/'+query+'#verification');
    } finally { human.window.close(); agent.window.close(); }
  }
});

test('optional browser tools read local pages without fetching, executing or changing filters',async()=>{
  for (const [path,query,expected] of [
    ['','PostgreSQL','storage'],['','time limit','sandbox'],['agents/','peak memory','observability'],
    ['how-to/','test suite without installing','build'],['agents/','factory.cancel','planning'],['how-to/','refund','repair'],
    ['skills/','factory-preflight','factory-preflight'],['validation/','database','Service database selection'],
    ['how-to/first-run/',null,'first-run']
  ]){
    const dom=html(path);
    const doc=dom.window.document;
    let tool;
    Object.defineProperty(doc,'modelContext',{value:{registerTool:t=>{tool=t;}}});
    const script=doc.querySelector('script').textContent;
    assert.doesNotMatch(script,/fetch\(|XMLHttpRequest|sendBeacon|WebSocket\(/);
    dom.window.eval(script);
    assert.equal(tool.annotations.readOnlyHint,true);
    const before=doc.body.innerHTML;
    if(query) {
      const result=await tool.execute({query});
      assert.ok(result.matches.some(row=>(row.task ?? row.name)===expected),path);
      const miss=await tool.execute({query:'missing-keyword-for-test'});
      assert.deepEqual([...miss.matches],[]);
      assert.equal(miss.start_url,directory.start_url);
      assert.equal(miss.sandbox_url,directory.sandbox_url);
      assert.match(miss.next,/current goal/);
      await assert.rejects(tool.execute({query,extra:'private'}));
    } else {
      const record=await tool.execute({});
      assert.equal(record.task_url,tasks[expected].task_url);
      assert.match(record.verify,/42/);
    }
    assert.equal(doc.body.innerHTML,before);
    dom.window.close();
  }
});

test('six sandbox goals map to reviewed device tasks, their scopes and stop conditions',()=>{
  const catalog=json(directory.sandbox_url);
  assert.equal(catalog.read_only,true);
  assert.equal(catalog.markdown_url,directory.sandbox_guide_url);
  assert.equal(catalog.start_url,directory.start_url);
  assert.match(catalog.execution,/Preserve the selected isolation/);
  const guide=read(catalog.markdown_url);
  assert.doesNotMatch(guide,/\]\((?!https:\/\/)/);
  for (const href of [directory.sandbox_url,catalog.markdown_url]) assert.ok(read('llms.txt').includes('('+href+')'));
  const routes={'run-code':'sandbox','test-project':'build','reuse-workspace':'sandbox','choose-runtime':'sandbox',
    'inspect-job':'observability','compare-runtimes':'observability'};
  assert.deepEqual(Object.keys(catalog.goals),Object.keys(routes));
  assert.deepEqual(directory.sandbox_goals.map(g=>g.id),Object.keys(routes));
  const ajv = new Ajv();
  for (const [id,task] of Object.entries(routes)) {
    const g=catalog.goals[id];
    const row=json(g.task_url);
    assert.equal(g.task,task);
    assert.equal(g.task_url,tasks[task].task_url);
    assert.equal(row.sandbox_url,directory.sandbox_url);
    assert.ok(row.sandbox_goals.includes(id));
    assert.equal(row.preflight.target,task);
    assert.ok(ajv.validate(row.preflight.options_schema,g.options));
    assert.ok(row.actions.includes(g.action) || g.action===row.preflight.tool);
    assert.ok(g.verify && g.stop && g.instruction && g.inputs);
    assert.ok(read(row.markdown_url).includes(directory.sandbox_url));
    assert.ok(read(row.guide).includes('href="../../agents/#sandbox"'));
    assert.ok(guide.includes(g.action));
  }
  assert.deepEqual(catalog.goals['test-project'].options,{test_only:true});
  assert.deepEqual(catalog.goals['reuse-workspace'].options,{session:true});
  assert.equal(catalog.goals['choose-runtime'].action,'factory.onboard');
  assert.equal(catalog.goals['inspect-job'].action,'factory.status');
  assert.equal(catalog.goals['compare-runtimes'].action,'factory.jobs');
});

test('language selection keeps resident, paired, copied and handed-off requests in sync',async t=>{
  const home=html('/');
  t.after(()=>home.window.close());
  const doc=home.window.document;
  const catalog=json(directory.sandbox_url);
  assert.deepEqual(Object.keys(catalog.examples),['python','node','go','rust']);
  assert.match(doc.querySelector('#resident-source').textContent,/print\(6 \* 7\)/);
  assert.ok(doc.querySelector('#languages').hidden);
  let copied;
  home.window.navigator.clipboard={writeText:async text=>{copied=text}};
  home.window.eval(doc.querySelector('script').textContent);
  assert.equal(doc.querySelector('#languages').hidden,false);
  for(const [language,{label,input}] of Object.entries(catalog.examples)){
    doc.querySelector('#languages input[value="'+language+'"]').click();
    const action=JSON.parse(doc.querySelector('#external-source').textContent);
    assert.deepEqual(JSON.parse(action.args.text),input);
    assert.deepEqual(catalog.examples[language].options,{language});
    assert.equal(action.tool,'sandbox.run');
    assert.equal(doc.querySelector('#resident-source').textContent,'do sandbox.run answer-demo '+action.args.text);
    for (const caller of ['external','resident']) {
      doc.querySelector('[aria-controls="'+caller+'-job"]').click();
      doc.querySelector('[data-copy-source="'+caller+'-source"]').click();
      await Promise.resolve();
      assert.equal(copied,doc.querySelector('#'+caller+'-source').textContent);
    }
    const handoff=html(doc.querySelector('#handoff-example').href);
    const page=handoff.window.document;
    handoff.window.eval(page.querySelector('script').textContent);
    assert.equal(page.querySelector('#task').value,'goal-run-code');
    assert.equal(page.querySelector('#example').value,language);
    assert.ok(page.querySelector('#request').textContent.includes('6 × 7 in '+label));
    assert.equal(page.querySelector('#json').href,directory.sandbox_url);
    page.querySelector('#task').value='storage';
    page.querySelector('#task').dispatchEvent(new handoff.window.Event('change',{bubbles:true}));
    assert.equal(page.querySelector('#example').value,'');
    assert.ok(page.querySelector('#sample-choice').hidden);
    assert.equal(page.querySelector('#json').href,tasks.storage.task_url);
    assert.equal(handoff.window.location.search,'?task=storage');
    handoff.window.close();
  }
});

test('a sandbox link preserves read-only intent and never imports arbitrary code or targets',async t=>{
  const dom=html('/agents/?mode=check&goal=run-code&example=print-secret&token=private');
  t.after(()=>dom.window.close());
  const page=dom.window.document;
  const cards=page.querySelectorAll('[data-goal-link]');
  assert.equal(cards.length,6);
  for(const card of cards){
    const goal=directory.sandbox_goals.find(g=>g.id===card.dataset.goalLink);
    assert.equal(card.href,tasks[goal.task].guide); // Plain links without scripts
  }
  dom.window.eval(page.querySelector('script').textContent);
  assert.equal(page.querySelector('#example').value,'');
  assert.doesNotMatch(page.querySelector('#request').textContent,/print-secret|private|6 × 7/);
  for (const card of cards) {
    const id=card.dataset.goalLink;
    const target=html(card.href);
    const doc=target.window.document;
    let copied;
    target.window.navigator.clipboard={writeText:async text=>{copied=text}};
    target.window.eval(doc.querySelector('script').textContent);
    doc.querySelector('[data-copy]').click();
    await Promise.resolve();
    assert.equal(copied,doc.querySelector('#request').textContent);
    assert.ok(copied.includes(id) && copied.includes(directory.sandbox_url));
    assert.match(copied,/without submitting work/);
    assert.doesNotMatch(copied,/Complete the authorized work|print-secret|private|6 × 7/);
    assert.equal(doc.querySelector('#md').href,directory.sandbox_guide_url);
    doc.querySelector('input[value=complete]').click();
    const intent=doc.querySelector('#intent').textContent;
    if (id==='choose-runtime') assert.match(intent,/Do not start a job/);
    else {
      const g=json(directory.sandbox_url).goals[id];
      assert.ok(intent.includes('factory.onboard for '+g.task) && intent.includes(g.action) && intent.includes(g.verify));
      if (Object.keys(g.options).length) assert.ok(intent.includes(JSON.stringify(g.options)));
    }
    target.window.close();
  }
  const unknown=html('/agents/?goal=invalid&example=rust&task=storage');
  unknown.window.eval(unknown.window.document.querySelector('script').textContent);
  assert.equal(unknown.window.document.querySelector('#task').value,'');
  assert.equal(unknown.window.document.querySelector('#example').value,'');
  unknown.window.close();
});

test('the header switches views in both directions for each page and keeps all guide contexts',()=>{
  for(const path of ['', 'story/', 'skills/', 'validation/', 'how-to/', 'isolation/',
    ...Object.keys(tasks).map(task=>'how-to/'+task+'/')]) {
    const human=html(path);
    const doc=human.window.document;
    const entry=doc.querySelector('.topbar .agent-view');
    assert.equal(entry.nextElementSibling.className,'github');
    assert.equal(entry.pathname,'/agents/');
    assert.equal(doc.querySelector('.menu [href$="#factory-request"]').href,site+'#factory-request');
    const agent=html(entry.href);
    const page=agent.window.document;
    agent.window.eval(page.querySelector('script').textContent);
    const task=path.split('/')[1]||'';
    assert.equal(page.querySelector('#task').value,task);
    if(task) assert.equal(page.querySelector('#json').href,tasks[task].task_url);
    const back=page.querySelector('.topbar .human-view');
    assert.equal(back.nextElementSibling.className,'github');
    assert.equal(back.href,site+path);
    agent.window.close();
    human.window.close();
  }
});

test('agent instructions offer an access-only example and keep return links local',()=>{
  const agent=html('agents/?from=//invalid.example&task=invalid');
  const doc=agent.window.document;
  assert.equal(doc.querySelectorAll('#how-to-use ol li').length,3);
  assert.match(doc.querySelector('#how-to-use').textContent,/Copy brief.*paste it.*paired device/s);
  agent.window.eval(doc.querySelector('script').textContent);
  assert.equal(doc.querySelector('.human-view').href,site);
  const check=html(doc.querySelector('.instructions a[href*="mode=check"]').href);
  const page=check.window.document;
  check.window.eval(page.querySelector('script').textContent);
  assert.equal(page.querySelector('#task').value,'first-run');
  assert.ok(page.querySelector('[value=check]').checked);
  assert.match(page.querySelector('#request').textContent,/without submitting work/);
  check.window.close();
  agent.window.close();
});

test('new callers can find setup, owner approval and a scoped pairing brief without entering private data', async t=>{
  const dom=html('agents/');
  t.after(()=>dom.window.close());
  const doc=dom.window.document;
  const links=[...doc.querySelectorAll('#brief a')].map(a=>a.href);
  for (const field of ['setup_url','pairing_url','approval_url','verify_url']) {
    assert.ok(links.includes(directory.onboarding[field]));
    assert.ok(read(directory.start_url).includes(directory.onboarding[field]) || field==='verify_url');
  }
  assert.match(doc.querySelector('.compatibility').textContent,/build from main.*latest release.*predates/i);
  assert.equal(doc.querySelectorAll('textarea,input:not([type=radio])').length,0);
  assert.equal(doc.querySelector('#pairing').hidden,false);
  let copied;
  dom.window.navigator.clipboard={writeText:async text=>{copied=text}};
  dom.window.eval(doc.querySelector('script').textContent);
  assert.ok(doc.querySelector('#paired').hidden);
  doc.querySelector('#pairing [data-copy]').click();
  await Promise.resolve();
  assert.match(copied,/owner approval.*Do not install software or start a job/s);
  doc.querySelector('[aria-controls=paired]').click();
  assert.ok(doc.querySelector('#pairing').hidden && !doc.querySelector('#paired').hidden);
  doc.querySelector('[aria-controls=pairing]').click();
  assert.equal(doc.querySelector('#paired').hidden,true);
  assert.deepEqual(Array.from(doc.querySelectorAll('#sample-report dt'),el=>el.textContent),
    ['Result','Job name','Verification','Cleanup','Blockers']);
  assert.match(doc.querySelector('#sample-report').textContent,/24/);
  assert.ok(json(directory.validation_url).some(row=>row.name==='Independent onboarding'));
});

test('a supplied sandbox answer is verified against its input, independently of the first-job example',()=>{
  const sandbox=json(tasks.sandbox.task_url);
  assert.match(sandbox.verify,/expected output you supplied/);
  assert.doesNotMatch(sandbox.verify,/42/);
  assert.match(read(sandbox.markdown_url),/examples expect `42`/);
  assert.match(json(tasks['first-run'].task_url).verify,/42/);
});

test('human and agent switches keep each goal, example and access limit, including in the copied guide',()=>{
  const roundtrip=(params,check)=>{
    const open=path=>{
      const dom=html(path);
      dom.window.eval(dom.window.document.querySelector('script').textContent);
      return dom;
    };
    const agent=open('agents/?'+params+(check?'&mode=check':'')+'&token=discard-me#brief');
    const doc=agent.window.document;
    const before=doc.querySelector('#request').textContent;
    const link=doc.querySelector('.human-view').href;
    assert.equal(link,doc.querySelector('#guide').href);
    assert.ok(!link.includes('discard-me'));
    const human=open(link);
    const guide=human.window.document;
    const handoff=guide.querySelector('.agent-brief pre code').textContent;
    assert.equal(handoff,before,params+' must use the same handoff in both views');
    if(check){
      assert.match(handoff,/without submitting work/);
      assert.doesNotMatch(handoff,/Complete the authorized/);
    }
    const again=open(guide.querySelector('.agent-view').href);
    assert.equal(again.window.document.querySelector('#request').textContent,before);
    for(const dom of [agent,human,again]) dom.window.close();
  };
  for(const {id} of directory.sandbox_goals) {
    for(const check of [false,true]) roundtrip('goal='+id,check);
  }
  for(const lang of Object.keys(json(directory.sandbox_url).examples)) {
    for (const check of [false,true]) roundtrip('goal=run-code&example='+lang,check);
  }
  for(const task of Object.keys(tasks)) roundtrip('task='+task,true);
});

test('the optional browser tool sees the same selected read-only brief as its user',async t=>{
  const dom=html('agents/?goal=compare-runtimes&mode=check#brief');
  t.after(()=>dom.window.close());
  const doc=dom.window.document;
  let tool;
  Object.defineProperty(doc,'modelContext',{value:{registerTool:t=>{tool=t;}}});
  dom.window.eval(doc.querySelector('script').textContent);
  const result=await tool.execute({query:'compare runtimes'});
  assert.equal(result.selection.goal,'compare-runtimes');
  assert.equal(result.selection.task,'observability');
  assert.equal(result.selection.check_only,true);
  assert.match(result.next,/without submitting work/);
  assert.equal(result.selection.brief,doc.querySelector('#request').textContent);
  doc.querySelector('[aria-controls=pairing]').click();
  assert.equal((await tool.execute({query:'sandbox'})).selection.pairing,true);
});

test('monitoring examples, limitations, evidence and actions agree in HTML, JSON and both handoffs',()=>{
  const monitor=json(directory.monitoring_url);
  assert.equal(monitor.read_only,true);
  assert.equal(monitor.simulated,true);
  assert.equal(monitor.device_connected,false);
  assert.match(monitor.scope,/32 recent jobs.*64 across callers/);
  assert.ok(read(directory.markdown_index_url).includes(directory.monitoring_url));
  const sandbox=json(directory.sandbox_url);
  const frame=html('console/');
  frame.window.eval(frame.window.document.querySelector('script').textContent);
  const outcomes=frame.window.document.querySelector('#program-outcomes').textContent;
  const gauges=monitor.sample_gauges;
  assert.ok(outcomes.includes(gauges.objectives_accepted+' of '+gauges.objectives_finished));
  assert.ok(outcomes.includes('USD '+(gauges.cost_per_accepted_change_micros/1e6).toFixed(6)));
  frame.window.close();
  for (const path of ['/?mode=check#demo','agents/?from=demo&mode=check#monitoring']) {
    const dom=html(path);
    const doc=dom.window.document;
    dom.window.eval(doc.querySelector('script').textContent);
    const section=doc.querySelector('#monitoring');
    assert.ok(section.textContent.includes(monitor.boundary) && section.textContent.includes(monitor.scope));
    assert.equal(section.querySelector('[type="application/json"]').href,directory.monitoring_url);
    if(path.startsWith('agents/')) assert.equal(doc.querySelector('.human-view').href,site+'?mode=check#demo');
    const links=section.querySelectorAll('[data-monitor]');
    assert.equal(links.length,monitor.steps.length);
    monitor.steps.forEach((step,i)=>{
      const link=links[i], url=new URL(link.href);
      const row=json(step.task_url);
      const source=step.goal?sandbox.goals[step.goal]:row;
      assert.equal(row.task,step.task);
      assert.ok(link.textContent.includes(step.title) && link.textContent.includes(step.example));
      for (const field of ['verify','stop','instruction','inputs']) assert.equal(step[field],source[field]);
      assert.deepEqual(step.actions,step.goal?[source.action]:source.actions);
      assert.equal(url.searchParams.get('mode'),'check');
      assert.equal(url.pathname,path.startsWith('agents/')?'/agents/':'/how-to/'+step.task+'/');
      if (step.goal) assert.equal(url.searchParams.get('goal'),step.goal);
      const target=html(link.href);
      const brief=target.window.document;
      target.window.eval(brief.querySelector('script').textContent);
      assert.match(brief.querySelector('#request,.agent-brief pre code').textContent,/without submitting work/);
      target.window.close();
    });
    dom.window.close();
  }
});

test('approved workflows expose only their own inputs, read operations and resumable writes',()=>{
  const ids = Object.keys(tasks).filter(id=>tasks[id].onboard_scope==='workflow');
  assert.equal(ids.length,13);
  assert.deepEqual(directory.workflows.map(w=>w.task),ids);
  const ajv=new Ajv();
  const start=read(directory.start_url);
  assert.doesNotMatch(start,/\]\(FACTORY_/);
  for(const {task:id,task_url,reads,writes,read_only} of directory.workflows){
    const task=json(task_url);
    assert.equal(task.task,id);
    assert.deepEqual(task.workflow.reads,reads);
    assert.deepEqual(task.workflow.writes,writes);
    assert.equal(read_only,writes.length===0);
    assert.equal(task.actions.includes('factory.objective'),!read_only);
    assert.ok(start.includes(task.markdown_url));
    const ready=ajv.compile(task.preflight.options_schema);
    assert.ok(ready({ref:'approved-7'}));
    for (const invalid of [{},{ref:'x',op:'run'},{ref:'alias',isolation:'container'},
      {ref:'bad--ref'},{ref:'a'.repeat(49)},{ref:'../case'},{ref:'user',caller:'other'}]){
      assert.equal(ready(invalid),false,id);
    }
    const {example,resume}=task.workflow;
    const body=JSON.parse(example.text);
    assert.equal(body.workflow,id);
    assert.ok(ready({ref:body.ref}));
    assert.ok((example.action==='factory.objective'?writes:reads).includes(body.op));
    assert.ok(read(task.markdown_url).includes('do '+example.action+' '+example.target+' '+example.text));
    if(read_only){
      assert.equal(resume,undefined);
      assert.equal(example.action,'factory.progress');
    }else{
      assert.match(read(task.markdown_url),/workflow_limit.*stop and check the original operation.*before any retry/);
      assert.equal(resume.action,'factory.progress');
      assert.equal(resume.target,example.target);
      assert.deepEqual(JSON.parse(resume.text),{workflow:id,ref:body.ref,op:'resume'});
    }
  }
  assert.equal(JSON.parse(tasks['pr-check'].workflow.example.text).op,'plan');
  assert.deepEqual(directory.workflows.filter(w=>w.read_only).map(w=>w.task),
    ['review-eligibility','comparison','host-evidence','device-continuity','infra-review']);
});

test('private checks preserve the submitted reference and separate feedback from receipt readback',()=>{
  const goal=json(directory.verification_url);
  const task=json(goal.task_url);
  assert.equal(task.task,'private-check');
  assert.equal(task.task,directory.verification_goal.target);
  assert.equal(task.device,'build-worker');
  assert.equal(task.device,goal.device);
  const valid=new Ajv().compile(task.preflight.options_schema);
  const original={verification:'check-7',version:'v3',isolation:'container'};
  for (const isolation of ['container','gvisor','microvm']) assert.ok(valid({...original,isolation}));
  assert.ok(valid({...original,headroom:true}));
  for(const changed of [{headroom:false},{verification:'bad-'},{version:'A'},{isolation:'managed'},
      {ref:'project'},{verification:'x'.repeat(49)},{version:''}]) assert.equal(valid({...original,...changed}),false);
  assert.equal(goal.resume.text,goal.submit.text);
  assert.equal(goal.resume.request_matches,true);
  assert.equal(goal.feedback.requires_consent,true);
  assert.equal(goal.receipt.independently_pinned_key,true);
  assert.deepEqual(goal.receipt.require,{outcome:'pass',cleanup:'clear'});
  assert.doesNotMatch(goal.briefs.check,/factory\.submit|factory\.objective/);
});

test('both verification panels link to the same fourteen guides with check-only agent shortcuts',()=>{
  const expected=['private-check',...directory.workflows.map(w=>w.task)].sort();
  for (const path of ['/?mode=check#verification','/agents/#verification']){
    const dom=html(path);
    try {
      const doc=dom.window.document;
      const links=[...doc.querySelectorAll('.proof-routes [data-workflow]')];
      assert.deepEqual(links.map(a=>a.dataset.workflow).sort(),expected);
      dom.window.eval(doc.querySelector('script').textContent);
      for(const a of links) {
        const id=a.dataset.workflow;
        const expect=path.startsWith('/agents/') ? site+'agents/?task='+id+'&mode=check#brief' : tasks[id].guide+'?mode=check';
        assert.equal(a.href,expect);
      }
    } finally {dom.window.close();}
  }
});
