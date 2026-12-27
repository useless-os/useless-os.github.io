// These are ways to use existing device tasks. A goal ID is never a device target.
import assert from 'node:assert/strict';

export const examples = {
  python: {label:'Python', input:{python:'print(6 * 7)', expect:'42'}},
  node: {label:'Node.js', input:{language:'node', code:'console.log(6 * 7)', expect:'42'}},
  go: {label:'Go', input:{language:'go', code:'package main\nimport "fmt"\nfunc main() { fmt.Println(6 * 7) }', expect:'42'}},
  rust: {label:'Rust', input:{language:'rust', code:'fn main() { println!("{}", 6 * 7) }', expect:'42'}}
};

export const goals = {
  'run-code': {
    task:'sandbox', icon:'terminal', title:'Run supplied code',
    summary:'Check the output of a Python, Node.js, Go or Rust job.',
    inputs:'Language, code, expected output and any tests. Use a named example only when explicitly requested.',
    options:{}, action:'sandbox.run',
    instruction:'Check the selected language. Use a fresh job name. Send python for Python or language and code for Node.js, Go or Rust. Include expect and any tests. Poll factory.status by the same name.',
    verify:'Require completed, verified=true, matching output and cleanup=clear.',
    stop:'Stop if the language is disabled, a test fails or cleanup is uncertain.'
  },
  'test-project': {
    task:'build', icon:'toolbox', title:'Test a project',
    summary:'Run the test suite without installing or starting a worker.',
    inputs:'An approved repository, full revision, backend and builder. Include the source subdirectory if needed.',
    options:{test_only:true}, action:'factory.submit',
    instruction:'Submit source with repo, revision, backend, build and optional subdir. Set test_only=true under a fresh job name. Omit task and expect. Poll factory.status for the original job.',
    verify:'Check source_sha256, test_only=true, tests, output=passed, verified=true and cleanup=clear.',
    stop:'Stop on an unapproved source, missing offline dependencies, failed tests or uncertain cleanup.'
  },
  'reuse-workspace': {
    task:'sandbox', icon:'disk', title:'Reuse a workspace',
    summary:'Keep files between jobs with a time limit and a run budget.',
    inputs:'Related inline jobs at the same trust level, language, TTL of 10–900 seconds and 2–8 runs.',
    options:{session:true}, action:'sandbox.run',
    instruction:'Check language and session support. Start with session.ttl_seconds and session.max_runs. For follow-ups supply only session.id inside session. Keep the caller and isolation fixed and use fresh job names.',
    verify:'Check each result, expiry and remaining runs. Retained means still open. Verify cleanup=clear after the last use, expiry or authorized early close.',
    stop:'Stop on a changed caller, trust level or isolation, expired session or exhausted budget. The OpenShell adapter has no session support.'
  },
  'choose-runtime': {
    task:'sandbox', icon:'path', title:'Choose a runtime',
    summary:'Find an approved runtime with enough memory and disk space.',
    inputs:'Language, one required isolation or an ordered list of explicitly approved candidates, and optional min_ram_mib and min_free_mib.',
    options:{}, action:'factory.onboard',
    instruction:'Check readiness only. Pass isolation or candidates, never both. Inspect checked for candidate selection. Report the exact isolation and backend for a later authorized job.',
    verify:'Confirm the result meets the boundary and capacity requirements. A check reserves no capacity.',
    stop:'If no route qualifies, report blockers. Never widen the list, weaken isolation or run on the host.'
  },
  'inspect-job': {
    task:'observability', icon:'lens', title:'Inspect an interrupted job',
    summary:'Find the original job and check retries and cleanup.',
    inputs:'The original caller and job name.',
    options:{}, action:'factory.status',
    instruction:'Reconnect by name. Read provision_retries and steps. A fresh job may retry provisioning once before execution. Do not retry the work yourself.',
    verify:'Report the last stage, verification and cleanup. Distinguish pending, failed and completed results.',
    stop:'Never resubmit after a lost reply. Report pending cleanup and seek specific authority before cancellation.'
  },
  'compare-runtimes': {
    task:'observability', icon:'chip', title:'Compare runtimes',
    summary:'Compare duration, CPU time and peak memory across recent jobs.',
    inputs:'The intended caller and comparable workloads in its recent job history.',
    options:{}, action:'factory.jobs',
    instruction:'Read analytics.runtimes for up to 32 caller-visible jobs. Compare execution_ms per timed job and cpu_usec and memory_peak_bytes per measured disposable sandbox.',
    verify:'Report samples, mean and p95 per backend. Resource counters require a private cgroup and exclude shared sessions.',
    stop:'Report missing measurements as unknown. Avoid ranking runtimes across incomparable workloads.'
  }
};

export function goalsFor(task) {
  return Object.keys(goals).filter(id=>goals[id].task===task);
}

export function sandboxTopics(task) {
  return goalsFor(task).map(id=>{
    const {title,summary,inputs,verify} = goals[id];
    return [title,summary,inputs,verify].join(' ');
  }).join(' ');
}

export function sandboxDirectory({site,tasks,current,boundary,write}) {
  const guide = 'docs/SANDBOX_JOBS.md';
  const raw = 'https://raw.githubusercontent.com/rpgeeganage/useless_os/main/';
  const text = current(guide).split(/(```[\s\S]*?```)/g).map((part,i)=>i%2 ? part :
    part.replace(/\]\(([^)]+)\)/g,(_,path)=>']('+new URL(path,raw+guide).href+')')).join('');
  const catalog = {
    read_only:true, boundary, start_url:site+'agents/start.md', markdown_url:site+'agents/sandbox.md',
    usage:'Match the existing goal. Read its task_url for the skills and preflight schema. Use task as the factory.onboard target. Use options for readiness. For sandbox include the requested language. For sandbox and build preserve the authorized isolation or candidate constraints. Caller tasks take no overrides.',
    gate:'Require matching caller, task and isolation, ready=true and empty blocked and missing_actions. Stop for missing inputs or access. An access check never submits work.',
    execution:'Use the trusted device only. Preserve the selected isolation on submission. Never treat example code as the user’s input without an explicit request.',
    goals:{}, examples:Object.fromEntries(Object.entries(examples).map(([language,sample])=>
      [language,{...sample,options:{language}}]))
  };
  for (const [id,{icon,...goal}] of Object.entries(goals)) {
    const record = tasks[goal.task];
    assert(record && (goal.action==='factory.onboard' || record.actions.includes(goal.action)), 'Review sandbox goal '+id);
    catalog.goals[id] = {...goal, task_url:record.task_url};
  }
  write('agents/sandbox.json',JSON.stringify(catalog,null,2)+'\n');
  write('agents/sandbox.md',text);
}

// Render the first code sample at build time so it also works with scripts off.
export function sandboxExample(escape) {
  const args = {target:'answer-demo',text:JSON.stringify(examples.python.input)};
  const external = {type:'ACTION',seq:1,session_id:'demo',tool_call_id:'start-1',tool:'sandbox.run',args};
  const radios = Object.entries(examples).map(([id,{label,input}])=>
    `<label><input type="radio" name="language" value="${id}" data-input="${escape(JSON.stringify(input))}"${id==='python'?' checked':''}><span>${label}</span></label>`);
  return {
    radios:radios.join(''),
    resident:escape(`do ${external.tool} ${args.target} ${args.text}`),
    external:escape(JSON.stringify(external,null,2))
  };
}
