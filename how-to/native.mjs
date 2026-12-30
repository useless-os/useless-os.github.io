import assert from 'node:assert/strict';

// Keep these in product catalog order. The method is the action in the worked example.
export const nativeRoutes = [
  ['private-check','Check a proposed fix privately','Run','lens','factory.submit','Approved fix','Verdict'],
  ['check-draft','Draft and review a private check','Automate','book','factory.objective','Draft','Review'],
  ['pr-check','Check a private pull request','Run','gears','factory.progress','PR number','Dry run'],
  ['issue-proposal','Propose an objective from an issue','Automate','idea','factory.objective','Issue','Proposal'],
  ['dependency-proposal','Propose a dependency fix','Automate','toolbox','factory.objective','Finding','One change'],
  ['review-eligibility','Explain review eligibility','Inspect','lens','factory.progress','Revision','Review status'],
  ['study','Run a blinded study','Run','book','factory.objective','Ticket','Blind case'],
  ['comparison','Compare recorded results and costs','Inspect','lens','factory.progress','Records','Summary'],
  ['host-evidence','Inspect stored host evidence','Inspect','chip','factory.progress','Inventory','Readiness'],
  ['rollout-rehearsal','Rehearse a rollout','Run','rocket','factory.objective','Revision','Test canary'],
  ['recovery-rehearsal','Rehearse recovery end to end','Run','toolbox','factory.objective','Test release','Rollback'],
  ['restore-rehearsal','Rehearse a verifier restore','Run','disk','factory.objective','Test backup','Restored copy'],
  ['device-continuity','Report device continuity','Inspect','chip','factory.progress','Saved drill','Evidence'],
  ['infra-review','Review a rendered infrastructure plan','Inspect','path','factory.progress','Two plans','Changes']
];

const descriptions = {
  'private-check':'Check a fix against private cases, reconnect to the same job and verify its receipt.',
  'check-draft':'Keep cases private while a second person reviews the exact draft. Authors cannot approve their own work.',
  'pr-check':'Plan a private pull request check against the current base and head. Advisory reports stay in a recording transport.',
  'issue-proposal':'Turn one issue revision into a proposal. The proposal starts no worker and publishes nothing.',
  'dependency-proposal':'Propose one change for a blocking finding and compare the independent rescan.',
  'review-eligibility':'Find out what a reviewer still needs. Even a favorable result grants no merge or deployment rights.',
  study:'Separate case authors from scorers. Only the synthetic refund example runs. Historical replay is pending.',
  comparison:'Compare recorded reviewer, agent or pilot results. Missing prices stay unknown. No model is called.',
  'host-evidence':'Read the last stored run and image inventory. The agent makes no live probe.',
  'rollout-rehearsal':'Try a simulated canary against an approved revision in disposable state. The live release stays unchanged.',
  'recovery-rehearsal':'Follow a simulated failure through rollback and incident reporting. No live incident is sent.',
  'restore-rehearsal':'Restore a synthetic backup into a disposable folder and check that revoked access stays revoked.',
  'device-continuity':'Check capacity or read a saved edge exercise. The device stays online and no job moves.',
  'infra-review':'Compare two rendered plans against approved limits. The review never contacts the provider or applies changes.'
};

// The product uses a two-step private check and compact workflow chapters.
// Split the source at its actual request boundaries for the three-step website layout.
export function nativeChapter(chapter, task, id, dispatcher) {
  const intro = descriptions[id];
  assert(intro && chapter.startsWith(task.title+'\n'),id);
  if (id==='private-check') {
    const [heading,ready,submit] = chapter.trim().split(/^### /m);
    const [run,receipt] = submit.split('\n\nTo verify a finished private check, ');
    assert(receipt && heading.includes('private-check'));
    const inputs=heading.trim().split('\n\n')[1];
    return {intro,steps:[
      ready.trim().replace('\n\n','\n\n'+inputs+'\n\n'),
      run, 'Verify the receipt\n\nTo verify a finished private check, '+receipt
    ]};
  }

  const [,reference,instruction,operations,paired,resident,check,stop,...rest] = chapter.trim().split('\n\n');
  assert.equal(rest.length,0,id);
  assert.equal(instruction,task.instruction,id);
  assert(reference.includes(task.inputs) && check.startsWith('> Check ') && stop.startsWith('> Stop '),id);
  const names = s => Array.from(s.matchAll(/\x60([a-z-]+)\x60/g),m=>m[1]);
  const [,reads,writes,followup] = operations.match(/^Read ops: (.+?)\. Write ops: (.+?)\. (.+)$/);
  const workflow = {reads:names(reads),writes:names(writes)};
  workflow.read_only = !workflow.writes.length;
  assert.equal(!workflow.read_only,task.actions.includes('factory.objective'),id);
  // Reject a guide that has drifted from the device's operation table.
  const table = [...dispatcher.matchAll(/workflow!\(\s*"([a-z-]+)",\s*"\w+",\s*(\[[^\]]*\]),\s*(\[[^\]]*\])\s*\)/g)];
  const row = table.find(match=>match[1]===id);
  assert(row,'Missing workflow '+id);
  assert.deepEqual(workflow.reads,JSON.parse(row[2]),id);
  assert.deepEqual(workflow.writes,JSON.parse(row[3]),id);
  const examples = [paired,resident].map(block=>block
    .replace(/\b[a-f0-9]{40}\b/g,'<full-revision>')
    .replace(/\b[a-f0-9]{64}\b/g,'<archive-sha256>').split('\n'));
  const block = index => examples.map(lines=>[lines[0],lines[index],lines.at(-1)].join('\n')).join('\n\n');
  const [ready,example,resume] = examples[1].slice(1,-1);
  assert.equal(ready,'do factory.onboard '+id+' {"ref":"sample"}');
  const [,action,target,text] = example.match(/^do (factory\.(?:objective|progress)) (\S+) (.+)$/);
  const request = JSON.parse(text);
  assert(request.workflow===id && request.ref==='sample' &&
    workflow[action==='factory.objective'?'writes':'reads'].includes(request.op),id);
  workflow.example = {action,target,text};
  if (!workflow.read_only) workflow.resume = {action:'factory.progress',target,
    text:JSON.stringify({workflow:id,ref:request.ref,op:'resume'})};
  // Some source examples are reads (such as a PR plan). Only show resume for a write.
  const wrote = action==='factory.objective';
  if (wrote) assert.equal(resume,'do factory.progress '+target+' '+workflow.resume.text);
  const recovery = workflow.read_only ? followup :
    'After a lost write reply, read `factory.progress` with `resume` under the original caller, reference and operation name. '+
    'On `uncertain`, `workflow_limit` or `workflow_unavailable`, stop and check the original operation with the operator before any retry. '+
    'Only an identical request can be retried. Changing the input under the same name causes `operation_conflict`.';
  const guidance = 'Use one of the two examples at each step. Replace `sample` with the approved reference and `sample-1` with an operation name. Replace example inputs privately. Check your role in `factory.discover` and require `ready` with no blockers.';
  const steps = [
    ['Check access',task.inputs,guidance,block(1)].join('\n\n'),
    [wrote?'Send the authorized request':'Read the result',instruction,
      'Read operations include '+reads+'. '+(workflow.read_only?'This workflow is read-only.':'Writes require separate permission for '+writes+'.'),
      block(2)].join('\n\n'),
    [wrote?'Reconnect and verify':'Verify the result',recovery,...(wrote?[block(3)]:[]),check,stop].join('\n\n')
  ];
  return {intro,steps,workflow};
}
