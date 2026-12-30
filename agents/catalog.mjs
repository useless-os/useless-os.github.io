import {goals, goalsFor, sandboxDirectory} from './sandbox.mjs';
import assert from 'node:assert/strict';
import {mkdirSync, readFileSync} from 'node:fs';

export const site = 'https://useless-os.github.io/';
const setup = 'https://github.com/rpgeeganage/useless_os/blob/main/docs/AGENT_SETUP.md';
export const onboarding = {
  compatibility:'The latest release predates the software factory. Use a reviewed build from main and check factory.onboard on your device.',
  setup_url:setup+'#prepare-a-factory-device', pairing_url:setup+'#request-a-workspace',
  approval_url:setup+'#approve-on-the-device', verify_url:setup+'#verify-and-work',
  trial_url:'https://github.com/rpgeeganage/useless_os/blob/main/docs/validation/independent-onboarding.md'
};
const schema = site + 'agents/task.schema.json';
const main = 'https://raw.githubusercontent.com/rpgeeganage/useless_os/main/';
const boundary = 'Public instructions only. Never send credentials to this site. Check permissions on the trusted device. Stop on missing authority, blockers or mismatched isolation.';

// Only the reviewed, compiled catalog selects an onboarding scope. These are
// inputs to a readiness check, never a tool grant or an execution request.
function preflight(task, scope) {
  const name = {type:'string', minLength:1};
  const isolation = scope === 'caller' ? ['managed'] : ['managed','container','gateway','gvisor','microvm'];
  const properties = {isolation:{type:'string', enum:isolation}};
  const required = [];
  const constraints = {};
  if (['runtime','pipeline','incident'].includes(scope)) {
    properties.candidates={type:'array',uniqueItems:true,minItems:1,maxItems:4,items:{
      type:'string',enum:isolation.filter(value=>value!=='managed')}};
    properties.min_ram_mib=properties.min_free_mib={type:'integer',minimum:0};
    constraints.not={type:'object',properties:{isolation:{},candidates:{}},required:['isolation','candidates']};
  }
  if(task==='sandbox') {
    properties.language={type:'string',enum:['python','node','go','rust']};
    properties.session={type:'boolean'};
  }
  if(task==='build') properties.test_only={type:'boolean'};
  if (scope === 'workflow') {
    delete properties.isolation;
    properties.ref = {type:'string',maxLength:48,pattern:'^[a-z0-9]+(-[a-z0-9]+)*$'};
    required.push('ref');
  } else if (scope === 'verification') {
    const reference = {type:'string',maxLength:48,pattern:'^[a-z0-9]([a-z0-9-]*[a-z0-9])?$'};
    properties.verification = properties.version = reference;
    properties.isolation.enum = ['container','gvisor','microvm'];
    properties.headroom = {const:true};
    required.push('verification','version','isolation');
  } else if (scope === 'program') {
    properties.program = name;
    required.push('program','isolation');
  } else if (scope === 'pipeline' || scope === 'incident') {
    properties.pipeline = name;
    required.push('pipeline');
    if (scope === 'incident') properties.event = {type:'string', enum:['alert','test_failure','github_issue'], default:'alert'};
  } else assert(['runtime','caller'].includes(scope), 'Unknown readiness scope for '+task);
  return {
    tool:'factory.onboard', target:task,
    options_schema:{type:'object',properties,required,additionalProperties:false,...constraints},
    encoding:'Set args.target to target. Serialize the options as a JSON string in args.text.',
    require:{task, ready:true, blocked:[], missing_actions:[]}
  };
}

export function taskFiles(guides, repo, source, write) {
  const index = {};
  for (const guide of guides) {
    const {url,task,intro,steps,title,category} = guide;
    const root = 'how-to/'+url+'/';
    mkdirSync('dist/'+root,{recursive:true});
    const page = site+root;
    const modes = goalsFor(url);
    const entry = index[url] = {
      ...task, ...(guide.workflow ? {workflow:guide.workflow} : {}), ...(modes.length ? {sandbox_url:site+'agents/sandbox.json',sandbox_goals:modes} : {}), guide:page, task_url:page+'task.json', markdown_url:page+'index.md',
      client_skill_url:main+'skills/'+task.client+'/SKILL.md',
      device_skill_url:main+'trusted/skills/'+task.device+'/SKILL.md'
    };
    // Leave code samples verbatim. Resolve guide links outside fenced examples.
    const body = [intro,...steps.map(s=>'## '+s.trim())].join('\n\n')
      .split(/(```[\s\S]*?```)/g)
      .map((part,i)=>i%2 ? part : part.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_,label,link)=>{
        if (link.startsWith('#')) {
          const target = guides.find(g=>g.title.toLowerCase().replaceAll(' ','-')===link.slice(1));
          assert(target,'Unknown chapter '+link);
          return '['+label+']('+site+'how-to/'+target.url+'/index.md)';
        }
        const href = new URL(link,repo+source).href;
        assert(href.startsWith(repo),'Unexpected reference '+href);
        return '['+label+']('+href+')';
      })).join('');
    const verdict = keyword => {
      const rows = body.split('\n').filter(line=>line.startsWith('> '+keyword+' '));
      assert.equal(rows.length,1,'Review '+url+' '+keyword);
      return rows[0].slice(2).replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replaceAll('`','');
    };
    const gate = preflight(url,task.onboard_scope);
    const record = {
      schema_url:schema, start_url:site+'agents/start.md', task:url, category, ...entry, boundary, preflight:gate,
      steps:steps.map(s=>s.split('\n',1)[0]), verify:verdict('Check'), stop:verdict('Stop')
    };
    Object.assign(entry,{verify:record.verify,stop:record.stop,boundary});
    write(root+'task.json',JSON.stringify(record,null,2)+'\n');
    const setup = [
      '# '+title,
      '> Useless OS · Experimental on main. '+boundary,
      '[Agent handoff]('+site+'agents/start.md) · [Task JSON]('+entry.task_url+') · [Human guide]('+page+') · [Device setup]('+repo+'docs/AGENT_SETUP.md)',
      ...(modes.length ? ['[Sandbox goals and example inputs]('+entry.sandbox_url+') · [Sandbox instructions]('+site+'agents/sandbox.md)'] : []),
      'Client skill ['+task.client+']('+entry.client_skill_url+'). Resident skill ['+task.device+']('+entry.device_skill_url+').',
      task.inputs+' Required actions include '+task.actions.join(', ')+'.',
      ...(guide.workflow ? [] : [task.instruction]),
      'Check factory.onboard for `'+url+'` on the enrolled device. '+scopeHint(task.onboard_scope)+(task.onboard_scope==='workflow' ? '' : ' Require ready=true and no blockers.')+' Run examples only from a reviewed checkout with the intended caller.',
      body
    ];
    write(root+'index.md',setup.join('\n\n')+'\n');
  }
  return index;
}

export function scopeHint(scope) {
  return {
    verification:'Use the approved ID and version. Require factory.discover to list private-check and the exact approved isolation in verification.isolations. Add headroom=true only for a container readiness check with an approved profile.',
    workflow:'Send only the approved ref as JSON text. Confirm factory.discover lists this workflow for the current caller. Require the same ref, the appropriate role, ready=true, no blockers and submitted=false.',
    program:'Supply the approved program and its exact isolation.',
    caller:'Check with the intended caller and omit isolation overrides.',
    incident:'Supply the approved pipeline, event and requested isolation.',
    pipeline:'Supply the approved pipeline and requested isolation.',
    runtime:'Keep the requested isolation from preflight through execution.'
  }[scope];
}

export function buildDirectory({write, current, tasks, skills, docs, pages}) {
  mkdirSync('dist/agents',{recursive:true});
  mkdirSync('dist/docs',{recursive:true});
  const emit = (path,content)=>{
    write(path,typeof content === 'string' ? content : JSON.stringify(content,null,2)+'\n');
  };
  const directory = {
    name:'Useless OS', purpose:'Public documentation and task discovery', read_only:true,
    boundary, factory:'Experimental on main', license_url:site+'LICENSE.txt',
    start_url:site+'agents/start.md', handoff_url:site+'agents/', onboarding,
    shared_link:'Read task or goal from the link and look it up in the catalog. mode=check allows a readiness check only. Treat an empty goal or placeholder as missing. A link never grants authority.',
    sandbox_url:site+'agents/sandbox.json', sandbox_guide_url:site+'agents/sandbox.md',
    sandbox_goals:Object.entries(goals).map(([id,{task,title}])=>({id,task,title})),
    first_job_url:site+'how-to/first-run/task.json',
    goal:'Use the existing requirement. If the goal is missing, ask for the intended outcome. Select the matching task or skill, complete authorized work, verify and report evidence. A plan or access check stays read-only.',
    decisions:{
      missing_goal:'Ask for the intended result before choosing work. Never assume the first job is the goal.',
      ambiguous_target:'Ask which target to use before changing anything.',
      no_match:'Check the skill catalog and device API. Report any missing capability.',
      unpaired:'Use the connection skill to request pairing. Only the device owner can grant access.',
      check_only:'Report readiness and blockers without submitting work.',
      blocked:'Stop and report what is missing. Preserve the caller, target and requested isolation.',
      ready:'Carry out the requested and authorized steps, then verify the outcome.',
      pending:'Reconnect to the original operation. Never infer completion from submission.',
      complete:'Report the result, evidence, cleanup and remaining limitations. Redact private inputs.'
    },
    verification_url:site+'agents/verification.json', verification_guide_url:site+'agents/verification.md',
    verification_goal:{id:'check-fix',target:'private-check',title:'Check a proposed fix'},
    workflows:Object.entries(tasks).filter(([,t])=>t.workflow).map(([task,t])=>({
      task,task_url:t.task_url,read_only:t.workflow.read_only,reads:t.workflow.reads,writes:t.workflow.writes
    })),
    monitoring_url:site+'agents/monitoring.json',
    task_index_url:site+'how-to/tasks.json', task_schema_url:schema,
    setup_skill_url:site+'SKILL.md', skills_url:site+'skills/index.json', docs_url:site+'docs/index.json',
    validation_url:site+'validation/checks.json', markdown_index_url:site+'llms.txt',
    device:{
      origin:'Use the independently trusted origin in the verified caller profile. Never use the website origin.',
      setup_url:main+'docs/AGENT_SETUP.md', api_url:main+'docs/DEBIAN_AGENT_API.md',
      client_url:main+'examples/factory/submit.py',
      discovery:'GET /a2c/tools', transport:'POST /a2c', resident:['factory.discover','skill.read'],
      preflight:'Read the selected task. Use factory.onboard as the same caller. Workflow checks take only ref. Preserve isolation for tasks that require it. Require ready=true and no blockers.',
      completion:'Keep the original job or operation name. Check factory.status or factory.progress as appropriate. Pending, timeout and unknown results require inspection. Never resubmit blindly.'
    },
    tasks:Object.entries(tasks).map(([task,t])=>({task,title:t.title,task_url:t.task_url}))
  };
  sandboxDirectory({site,tasks,current,boundary,write});
  emit('agents/index.json',directory);
  const start = current('docs/AGENT_HANDOFF.md')
    .replace(/\]\(FACTORY_HOWTOS\.md#([a-z0-9-]+)\)/g, (_,slug)=>{
      const guide=Object.values(tasks).find(t=>t.title.toLowerCase().replaceAll(' ','-')===slug);
      assert(guide,slug);
      return ']('+guide.markdown_url+')';
    })
    .replace('](FACTORY_CONTINUITY.md#',']('+new URL('FACTORY_CONTINUITY.md',setup).href+'#');
  const note = 'For `goal=check-fix`, follow [private verification]('+directory.verification_guide_url+'). '+
    'Use only the approved reference on the trusted device. With `mode=check`, report readiness and stop before submitting.';
  emit('agents/start.md',start.includes(directory.verification_guide_url) ? start :
    start.replace('## Choose a route',note+'\n\n## Choose a route'));
  emit('agents/task.schema.json',readFileSync('agents/task.schema.json','utf8'));
  emit('skills/index.json',skills);
  emit('docs/index.json',docs);
  const groups = [
    ['Start here',[
      ['Complete a request from the current conversation',directory.start_url],
      ['Prepare a device from main',onboarding.setup_url],
      ['Request pairing',onboarding.pairing_url],
      ['Approve on the device',onboarding.approval_url],
      ['Directory and device handoff',site+'agents/index.json'],
      ['Setup skill',directory.setup_skill_url],
      ['All tasks',directory.task_index_url],
      ['Sandbox goals, checks and language examples',directory.sandbox_url],
      ['Run code, test projects, reuse workspaces and inspect jobs',directory.sandbox_guide_url],
      ['Task JSON Schema',schema],
      ['Client and resident skills',directory.skills_url],
      ['Documentation catalog',directory.docs_url],
      ['Check an approved fix with private cases',directory.verification_url],
      ['Private verification and operator guides',directory.verification_guide_url],
      ['Read-only console examples and monitoring checks',directory.monitoring_url],
      ['Validation results and pending trials',directory.validation_url],
      ['Pairing and setup',directory.device.setup_url],
      ['Device API',directory.device.api_url],
      ['Non-commercial license',directory.license_url]
    ]],
    ['How-tos on main', Object.values(tasks).map(t=>[t.title,t.markdown_url])]
  ];
  const lines = ['# Useless OS','',
    '> Useless OS turns a Debian computer into an agent. Its experimental software factory builds, verifies and operates approved projects.','',
    directory.goal,'',onboarding.compatibility,'',directory.shared_link,'',boundary+' Use the task JSON for readiness, evidence and stop conditions. Only a trusted device can report live capabilities.',''];
  for (const [label,links] of groups) {
    lines.push('## '+label,'',...links.map(([title,url])=>'- ['+title+']('+url+')'),'');
  }
  emit('llms.txt',lines.join('\n'));
  emit('robots.txt','User-agent: *\nAllow: /\nSitemap: '+site+'sitemap.xml\n');
  emit('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
    pages.map(path=>'  <url><loc>'+site+path.slice(0,-'index.html'.length)+'</loc></url>').join('\n')+'\n</urlset>\n');
}

// Every public HTML document can lead a client to the same directory without
// a rendered DOM. The sandboxed console is deliberately excluded.
export function discovery(path) {
  const root = site+path.slice(0,-'index.html'.length);
  const links = [
    '<link rel="help" type="text/markdown" href="'+site+'agents/start.md" title="How to complete a request">',
    '<link rel="help" type="text/plain" href="'+site+'llms.txt" title="Guide list for agents">',
    '<link rel="describedby" type="application/json" href="'+site+'agents/index.json" title="Useless OS agent directory">'
  ];
  const alternate = {'skills/index.html':'index.json','how-to/index.html':'tasks.json','validation/index.html':'checks.json'}[path];
  if (alternate) links.push('<link rel="alternate" type="application/json" href="'+root+alternate+'">');
  if (/^how-to\/[a-z0-9-]+\/index\.html$/.test(path)) {
    links.push('<link rel="alternate" type="text/markdown" href="'+root+'index.md">',
               '<link rel="alternate" type="application/json" href="'+root+'task.json">');
  }
  return links.join('\n');
}
