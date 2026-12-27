// Only share options from the reviewed catalog. The real inputs stay in chat.
(() => {
  const find = selector => document.querySelector(selector);
  const picker = find('#task');
  const choices = picker.closest('.choices');
  const example = find('#example');
  const copy = find('#paired [data-copy]');
  const label = copy.textContent;
  const canonical = find('link[rel=canonical]').href;
  const params = new URLSearchParams(location.search);
  const origin = params.get('from');
  const section = ['story','skills','how-to','validation','isolation'].includes(origin) ? '../'+origin+'/' : '../';
  const option = Array.from(picker.options).find(o=>o.dataset.goal
    ? o.dataset.goal===params.get('goal') : !params.has('goal') && o.value===params.get('task'));
  if (option) picker.value = option.value;
  if (option?.dataset.goal==='run-code' && Array.from(example.options).some(o=>o.value===params.get('example'))) {
    example.value = params.get('example');
  }
  const checkOnly = params.getAll('mode').includes('check');
  if (checkOnly) choices.querySelector('input[value=check]').checked = true;

  function update(event) {
    const choice = picker.selectedOptions[0];
    const goal = choice.dataset.goal;
    const task = choice.dataset.target || choice.value;
    const base = task ? '../how-to/' + task + '/' : '../how-to/';
    const json = goal ? 'sandbox.json' : task ? base+'task.json' : base+'tasks.json';
    const check = choices.querySelector('input:checked').value === 'check';
    find('#sample-choice').hidden = goal!=='run-code';
    if (goal!=='run-code') example.value = '';
    const context = new URLSearchParams();
    if (goal) context.set('goal',goal);
    if (example.value) context.set('example',example.value);
    if (check) context.set('mode','check');
    const query = context.size ? '?'+context.toString() : '';
    const human = task ? base : location.hash==='#sandbox' ? '../' : section;
    find('.human-view').href = human+query+(!task && location.hash==='#sandbox' ? '#factory-request' : '');
    find('#guide').href = base+query;
    find('#guide').textContent = task ? 'Open guide' : 'All guides';
    find('#json').href = json;
    find('#json').textContent = goal ? 'Sandbox JSON' : task ? 'Task JSON' : 'Task index';
    find('#md').href = goal ? 'sandbox.md' : task ? base+'index.md' : 'start.md';

    const sample = example.value && example.selectedOptions[0].textContent;
    const inputs = sample ? 'The selected example and an approved sandbox for '+example.value+'.'
      : choice.dataset.inputs || 'The result you want, the intended target and how to verify success.';
    find('#inputs').textContent = inputs;
    find('#input-line').textContent = 'Required inputs — '+inputs;
    const outcome = sample ? 'verify the '+sample+' example.' : '[describe the result you want in chat].';
    const readiness = check || goal==='choose-runtime';
    find('#goal-line').textContent = 'Use Useless OS to '+(readiness ? 'check readiness for' : 'complete')+' this goal — '+outcome;
    let title = task ? 'Task — '+choice.textContent+'.' : 'Use my current goal.';
    if (goal) title = choice.textContent+' (goal '+goal+').';
    if (sample) title = 'Use goal run-code, example '+example.value+'. Expect 42.';
    find('#task-title').textContent = title;
    find('#task-url').textContent = new URL(task ? json : 'start.md',canonical).href;
    let intent = 'Complete the authorized work on my trusted device. Verify the result and report evidence.';
    if (check) {
      intent = 'Check readiness on my trusted device without submitting work. Report blockers, required inputs and what would prove success.';
    } else if (goal==='choose-runtime') {
      intent = 'Check approved routes on my trusted device. Report the matching isolation and backend or blockers. Do not start a job.';
    } else if (goal) {
      const {action,verify,options} = choice.dataset;
      const settings = options==='{}' ? '' : ' with '+options;
      intent = 'Check factory.onboard for '+task+settings+' on my trusted device. Only use '+action+' if authorized and ready. '+verify;
    }
    find('#intent').textContent = (sample ? '' : 'If the goal is missing, ask me before acting. ')+intent;
    copy.textContent = label;
    for (const card of document.querySelectorAll('[data-goal-link]')) {
      card.href = '?goal='+card.dataset.goalLink+(check?'&mode=check':'')+'#brief';
      if (card.dataset.goalLink===goal) card.setAttribute('aria-current','true');
      else card.removeAttribute('aria-current');
    }
    if (event) {
      if (!goal && task) context.set('task',task);
      const route = new URL(location.pathname,location.origin);
      route.search = context.toString();
      route.hash = 'brief';
      history.replaceState(null,'',route);
    }
  }

  const connection = find('.connection');
  const panels = [...connection.querySelectorAll('button')];
  function show(id) {
    for (const button of panels) {
      const panel = document.getElementById(button.getAttribute('aria-controls'));
      panel.hidden = panel.id!==id;
      button.setAttribute('aria-pressed',String(!panel.hidden));
    }
  }
  for (const button of panels) button.addEventListener('click',()=>show(button.getAttribute('aria-controls')));
  window.addEventListener('hashchange',()=>update());
  choices.addEventListener('change', update);
  update();
  connection.hidden = false;
  show(option || checkOnly || location.hash==='#brief' ? 'paired' : 'pairing');
})();
