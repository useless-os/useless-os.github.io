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
  const showcase=hero.querySelector('.actions a[href="agents/"]');
  assert.equal(showcase.href,directory.handoff_url);
  assert.equal(showcase.textContent.trim(),'See agent view');
  assert.equal(hero.querySelector('a[href="#demo"]').hash,'#demo');
  assert.equal(hero.querySelector('a[href="how-to/"]').href,site+'how-to/');
  homepage.window.close();
  assert.ok(read('/').includes('href="agents/start.md"'));
  assert.ok(list.includes('('+directory.start_url+')'));
  assert.match(start,/Do your thing/);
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
    const sample = {caller:{},runtime:{isolation:'container'},pipeline:{pipeline:'example'},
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
    assert.ok(doc.querySelector('.agent-brief pre code').textContent.includes(task_url));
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
  assert.equal(picker.options.length,Object.keys(tasks).length+1);
  const copy=async()=>{
    doc.querySelector('[data-copy]').click();
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(copied,doc.querySelector('#request').textContent);
  };
  assert.equal(picker.value,'');
  await copy();
  assert.ok(copied.includes(directory.start_url) && copied.includes('Use my current goal'));
  assert.match(copied,/Complete the authorized work/);
  for(const [name,row] of Object.entries(tasks)) {
    picker.value=name;
    picker.dispatchEvent(new dom.window.Event('change',{bubbles:true}));
    assert.equal(doc.querySelector('#guide').href,row.guide);
    assert.equal(doc.querySelector('#json').href,row.task_url);
    assert.equal(doc.querySelector('#md').href,row.markdown_url);
    doc.querySelector('input[value=complete]').click();
    await copy();
    assert.match(copied,/Complete the authorized work/);
    assert.ok(copied.includes(row.title) && copied.includes(row.task_url));
    doc.querySelector('input[value=check]').click();
    await copy();
    assert.doesNotMatch(copied,/Complete the authorized work/);
    assert.ok(copied.includes(row.title) && copied.includes(row.task_url));
    assert.match(copied,/without submitting work/);
  }
});

test('optional browser tools read local pages without fetching, executing or changing filters',async()=>{
  for (const [path,query,expected] of [
    ['','PostgreSQL','storage'],['agents/','factory.cancel','planning'],['how-to/','refund','repair'],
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
