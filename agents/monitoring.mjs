// This is a walkthrough of scripted data. All real reads require the original caller.
import {goals} from './sandbox.mjs';

export const previewGauges = {objectives_finished:1,objectives_accepted:1,cost_per_accepted_change_micros:4800};

export function monitoring(tasks) {
  const steps = [
    {title:'Find a failed test',task:'observability',example:'Open Job issues for the tests-only failure. Export issues shows a verified job waiting to send telemetry.'},
    {title:'Check the cost of a fix',task:'metrics',example:'Open Program activity. One objective delivered a change. Follow its stage to the reviewed job.'},
    {title:'Compare runtimes',goal:'compare-runtimes',task:'observability',example:'Open Factory health. Check sample counts before comparing CPU time, peak memory and execution time.'}
  ];
  return {
    read_only:true, simulated:true, device_connected:false, guide_url:'https://useless-os.github.io/#demo',
    boundary:'Scripted sample data. The public console cannot connect to a device or control a job.',
    scope:'On a device, agents see up to 32 recent jobs for their own caller. Authorized operators can inspect up to 64 across callers.',
    sample_gauges:previewGauges,
    steps:steps.map(step=>{
      const task=tasks[step.task];
      const spec=step.goal ? goals[step.goal] : task;
      return {...step,task_url:task.task_url,inputs:spec.inputs,actions:step.goal?[spec.action]:task.actions,
        instruction:spec.instruction,verify:spec.verify,stop:spec.stop};
    })
  };
}

export function walkthrough(data, agent=false) {
  const start=agent ? '../' : '';
  const links=data.steps.map((step,i)=>{
    const param=step.goal ? 'goal='+step.goal : 'task='+step.task;
    const href=agent ? '?'+param+'#brief' : 'how-to/'+step.task+'/'+(step.goal?'?'+param:'');
    return `<li><a href="${href}" data-monitor="${param}"><small>0${i+1} · ${agent?'Agent brief':'Guide'}</small>
      <strong>${step.title} <span aria-hidden="true">↗</span></strong><span>${step.example}</span></a></li>`;
  }).join('');
  return `<section class="monitor-walk" id="monitoring" aria-labelledby="monitor-title">
    <h3 id="monitor-title">${agent?'<a href="../#demo">Open the console demo ↗</a>':'Try the Factory tab'}</h3>
    <p>${data.boundary}</p><ol>${links}</ol>
    <p>${data.scope} <a href="${start}agents/monitoring.json" type="application/json">Monitoring JSON</a> ·
    <a href="${agent?'../validation/':'validation/'}">Validation results</a></p>
  </section>`;
}
