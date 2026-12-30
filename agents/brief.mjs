// This one formatter runs at build time for plain HTML and in both interactive views.
// Inputs come exclusively from the reviewed catalog. Never copy free-form URL parameters.
export function briefFor(spec, check, sample = '') {
  const {id, title, inputs, url, target, actions, client, device, scope, instruction, verify, stop, goal, options} = spec;
  const readiness = check || goal === 'choose-runtime';
  const example = sample ? '6 × 7 in '+({node:'Node.js',go:'Go',rust:'Rust',python:'Python'})[sample] : '';
  const result = example ? 'verify the '+example+' example.' : '[describe the result you want in chat].';
  const heading = 'Use Useless OS to '+(readiness ? 'check readiness for' : 'complete')+' this goal — '+result;
  const task = example ? 'Use goal run-code, example '+sample+'. Expect 42.' :
    goal ? title+' (goal '+goal+').' : id ? 'Task — '+title+'.' : 'Use my current goal.';
  const needed = sample ? 'The selected example and an approved sandbox for '+sample+'.' : inputs;
  const required = 'Required inputs — '+needed;
  const plan = [];
  if (!sample) plan.push('If the goal is missing, ask me before acting.');
  if (target) {
    const settings = {...options};
    if (sample) settings.language = sample;
    const config = Object.keys(settings).length ? ' with '+JSON.stringify(settings) : '';
    plan.push('Check factory.onboard for '+target+config+' on my trusted device. '+scope);
  }
  if (check) {
    plan.push('Check readiness only, without submitting work. Report missing inputs, permissions and blockers. Stop after this check.');
  } else if (goal === 'choose-runtime') {
    plan.push('Do not start a job.',instruction,verify,stop);
  } else {
    plan.push('Complete the authorized work only if ready. Stop on missing authority or blockers.');
    if (target) {
      plan.push('Skills — '+client+' (client), '+device+' (resident). Actions — '+actions.join(', ')+'.');
      plan.push(instruction,verify,stop);
    } else {
      plan.push('Verify the result and report evidence.');
    }
  }
  const intent = plan.join(' ');
  return {heading,task,url,needed,required,intent,text:[heading,task+' Read '+url,required,intent].join('\n')};
}

export function briefSpec(id, task, scope, goal, variant) {
  const fields = variant || task;
  let instruction = fields.instruction;
  if (task.workflow) {
    const {reads,writes,read_only} = task.workflow;
    const read = 'Read with factory.progress ('+reads.join(', ')+').';
    const write = read_only ? 'This workflow is read-only.' :
      'Only authorized writes use factory.objective ('+writes.join(', ')+') with a fresh operation name. After a lost write reply use factory.progress with op resume under the same name.';
    instruction = [instruction,read,write,'Send workflow, ref, op and any required input as JSON text. Stop on an uncertain result.'].join(' ');
  }
  return {id, target:id, title:fields.title, inputs:fields.inputs, scope, goal, options:variant?.options,
    url:goal ? task.sandbox_url : task.task_url, client:task.client, device:task.device,
    actions:goal ? [variant.action] : task.actions, instruction, verify:fields.verify, stop:fields.stop};
}
