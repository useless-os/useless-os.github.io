import {briefFor} from './brief.mjs';

// Preserve the public check-fix link when the product's readiness task changes.
// Keep it separate from the normal project and signed patch schemas.
const site = 'https://useless-os.github.io/';
const repo = 'https://github.com/rpgeeganage/useless_os/blob/main/';
const request = {verification:'<approved-id>',version:'<approved-version>',isolation:'container'};
const resources = [
  ['Private checks','How an operator prepares a check, reads a receipt and reviews a failed run.','docs/PR_VERIFICATION.md'],
  ['Trial worksheet','Measure missed defects and false alarms using blinded examples.','docs/PR_TRIAL.md'],
  ['Verifier host','Check capacity, prepare a private runtime and rehearse a restore.','docs/VERIFIER_HOST.md'],
  ['Acceptance drafts','Keep proposed cases private until an independent review.','examples/factory/acceptance.py'],
  ['PR rehearsal','Follow a simulated private pull request with a recording transport.','examples/factory/pr_check.py'],
  ['Agent comparison','Compare agents on the same tasks using supplied records. No model calls.','scripts/agent_comparison.py'],
  ['Infrastructure review','Read a rendered plan offline. No provider calls or infrastructure changes.','examples/factory/infra_review.py'],
  ['Recovery rehearsal','Follow an interrupted rollout, rollback and incident in a simulation.','scripts/controller_smoke.py'],
  ['Pilot costs','Review repeat usage, accepted changes and missing prices offline.','scripts/pilot_summary.py'],
  ['Check a receipt','An operator can verify a private receipt with a separately trusted key.','examples/verify_check.rs'],
  ['Dependency repairs','Compare approved pins and review a proposed dependency fix.','examples/factory/maintenance.py'],
  ['Recovery and health','Read the rollout, health checks and rollback boundaries.','docs/FACTORY_CONTINUITY.md']
].map(([title,description,path])=>({title,description,url:repo+path}));

export const verification = {
  goal:'check-fix',id:'private-check',target:'private-check',title:'Check a proposed fix',
  url:site+'agents/verification.json',markdown_url:site+'agents/verification.md',
  guide:site+'#verification',task_url:site+'how-to/private-check/task.json',handoff:site+'agents/?goal=check-fix#brief',
  inputs:'The approved check ID and version and an authorized caller. For a new submission, choose a fresh job name. Keep private cases on the verifier.',
  client:'software-factory',device:'build-worker',
  client_skill_url:repo+'skills/software-factory/SKILL.md',
  device_skill_url:repo+'trusted/skills/build-worker/SKILL.md',
  discovery:{method:'GET',path:'/a2c/tools',tool:'factory.discover',required_capability:'verification'},
  actions:['factory.discover','factory.onboard','sandbox.status','factory.submit','factory.status'],
  options:request,
  scope:'Replace both placeholders privately. Use GET /a2c/tools and factory.discover as the same caller. Require verification.task=private-check, ready=true and no blockers. Use the approved isolation from verification.isolations and confirm the same backend. Never downgrade. Add headroom=true only for a container readiness check with an approved profile.',
  instruction:'Submit only verification, version and isolation to factory.submit once under a fresh job name. Poll factory.status under the original caller and job name. After a lost reply, send the original request to status and require request_matches=true. Pending work is unfinished.',
  verify:'Require the same name, verification=true, status=completed, verified=true and cleanup=clear. Report the verdict and cleanup only.',
  stop:'Stop on refusal, missing authority, changed inputs or uncertain cleanup. Never expose private cases, retry under a new name, publish a check or merge code.',
  availability:'Experimental on main. The site cannot contact a device. Live GitHub reporting is unavailable here.',
  preflight:{tool:'factory.onboard',target:'private-check',text:JSON.stringify(request),optional:{headroom:true},read_only:true},
  submit:{tool:'factory.submit',target:'<fresh-job-name>',text:JSON.stringify(request),requires_authorization:true},
  resume:{tool:'factory.status',target:'<original-job-name>',text:JSON.stringify(request),same_caller:true,request_matches:true,resubmit:false},
  feedback:{tool:'factory.status',target:'<original-job-name>',text:'feedback',requires_consent:true},
  receipt:{tool:'factory.status',target:'<original-job-name>',
    text:JSON.stringify({receipt:{version:request.version,base:'<full-base-revision>',head:'<full-head-revision>'}}),
    require:{outcome:'pass',cleanup:'clear'},independently_pinned_key:true},
  sample:{simulated:true,expected:42,results:[
    {label:'Original',output:50,verdict:'Missed refund'},
    {label:'First fix',output:58,verdict:'Still wrong'},
    {label:'Corrected',output:42,verdict:'Matches'}
  ]},resources
};

export function writeVerification({write,current,tasks}) {
  const client = current('examples/factory/submit.py');
  const task = tasks[verification.target];
  if (task.onboard_scope!=='verification' || task.device!==verification.device || task.client!==verification.client ||
      task.task_url!==verification.task_url || JSON.stringify(task.actions)!==JSON.stringify(verification.actions) ||
      !client.includes('verification_request(') || !client.includes('--verification-resume') || !client.includes('--receipt') ||
      !current('src/factory/jobs/onboard.rs').includes('headroom') ||
      !current('src/factory/jobs/workflow.rs').includes('"task": "private-check"')) {
    throw new Error('Review the verification request and readiness contract');
  }
  for (const item of resources) current(item.url.slice(repo.length));
  const v=verification;
  const briefs={check:briefFor(v,true).text,run:briefFor(v,false).text};
  write('agents/verification.json',JSON.stringify({...v,briefs},null,2)+'\n');
  write('agents/verification.md',[
    '# '+v.title,'',v.availability,'',v.inputs,'',
    '[Client skill]('+v.client_skill_url+') · [Resident skill]('+v.device_skill_url+') · [Readiness and request JSON]('+v.url+')','',
    '## Check access only','',briefs.check,'',
    '## Authorized check','',briefs.run,'',
    '## Reconnect and verify','',
    'Use [the private-check guide]('+task.markdown_url+') for both caller examples, optional feedback and receipt readback. An authorized caller can check a stored receipt with factory.status against the original version, base and head. Require outcome=pass and cleanup=clear. Never publish a private receipt.','',
    '## Operator and offline guides','',
    ...v.resources.map(item=>'- ['+item.title+']('+item.url+'). '+item.description),''
  ].join('\n'));
}

export function verificationPanel(escape,tasks,agent=false) {
  const v = verification;
  const start = agent ? '' : 'agents/';
  const groups = [
    ['Check a change',['private-check','check-draft','pr-check','issue-proposal','dependency-proposal','review-eligibility']],
    ['Review evidence',['study','comparison','host-evidence','infra-review']],
    ['Rehearse recovery',['rollout-rehearsal','recovery-rehearsal','restore-rehearsal','device-continuity']]
  ];
  const routes = groups.map(([label,ids])=>{
    const links = ids.map(id=>{
      const href = agent ? '?task='+id+'&amp;mode=check#brief' : 'how-to/'+id+'/';
      return '<a data-proof data-workflow="'+id+'" '+(agent?'data-readiness ':'')+'href="'+href+'">'+escape(tasks[id].title)+' →</a>';
    });
    return '<div><h3>'+label+'</h3>'+links.join('')+'</div>';
  }).join('');
  const links = v.resources.map(item=>'<a href="'+item.url+'"><strong>'+escape(item.title)+' ↗</strong>'+escape(item.description)+'</a>').join('');
  const rows = v.sample.results.map(row=>'<tr><th scope="row">'+row.label+'</th><td>'+row.output+'</td><td>'+row.verdict+'</td></tr>').join('');
  const body = agent ?
    '<h2 id="verify-title">Check one approved fix.</h2><p>'+escape(v.inputs)+'</p><p>Use the verification entry in <code>factory.discover</code>. Send the reference as JSON text to <code>factory.onboard</code> with target <code>private-check</code>. Confirm the exact isolation. Use <code>headroom</code> only at readiness for an approved container profile.</p>' :
    '<h2 id="verify-title">Did the fix work?</h2><p>A sale of 50 and a refund of 8 should total 42. The first fix passes the sales tests but adds the refund. An independent check catches the mistake.</p><p>An operator prepares the private case. Your agent gets a verdict without seeing the answer.</p>';
  const example = agent ?
    '<aside><h3>Request template</h3><pre tabindex="0"><code>'+escape(JSON.stringify(request,null,2))+'</code></pre><p>'+escape(v.verify)+'</p><p>On reconnect, keep the caller and job name. Never submit a second copy.</p></aside>' :
    '<aside><table><caption>Refund example · simulated</caption><thead><tr><th>Revision</th><th>Total</th><th>Result</th></tr></thead><tbody>'+rows+'</tbody></table><p>A match covers this case. A completed job also needs verified output and clear cleanup.</p></aside>';
  const brief = briefFor(v,true).text;
  return `<section class="wrap proof" id="verification" aria-labelledby="verify-title">
    <div class="proof-pair"><div><div class="eyebrow"><i class="marker"></i>Private verification · Experimental on main</div>
      ${body}
      <div class="proof-links"><a class="proof-primary" data-readiness data-proof href="${start}?goal=check-fix&amp;mode=check#brief">Check access first →</a>
        <a data-proof href="${start}?goal=check-fix#brief">Prepare an agent brief →</a></div>
      <p class="proof-note">This site sends nothing to a device or GitHub. A check grants no permission to publish, merge or deploy.</p>
    </div>${example}</div>
    <details><summary>Copy a read-only request</summary>
      <div class="proof-text"><pre tabindex="0"><code id="verification-brief">${escape(brief)}</code></pre>
      <button type="button" data-proof-copy aria-live="polite" hidden><span>Copy request</span></button></div>
    </details>
    <details class="proof-tasks"><summary>${agent?'Check access to another task':'Explore checks, reviews and recovery drills'}</summary>
      <p>${agent?'Choose a task to prepare a read-only brief. Workflow readiness uses one approved <code>ref</code>.':'Choose a guide for your agent. Pull request reports stay in a simulation. Rehearsals leave live devices and releases unchanged.'}</p>
      <div class="proof-routes">${routes}</div>
      <p>After an interruption, <a href="${agent?'../':''}how-to/rollout/#step-3" data-proof>check recovery and incident status</a> before retrying.</p>
    </details>
    <details><summary>Operator and offline guides</summary><div class="proof-grid">${links}</div></details>
    <nav class="proof-links" aria-label="Private verification">
      <a href="${agent?'../':''}how-to/private-check/" data-proof>Guide and receipt checks →</a>
      <a href="${start}verification.json" type="application/json">Request and checks · JSON</a>
      <a href="${start}verification.md" type="text/markdown">Instructions · Markdown</a>
      <a data-proof href="${agent?'../':'agents/'}?goal=check-fix#verification">${agent?'Human':'Agent'} view →</a>
    </nav>
  </section>`;
}
