// Select only options built from the reviewed catalog. Keep private inputs in
// the conversation. A URL can choose a public brief but never submit work.
(() => {
  const picker = document.querySelector('#task');
  const choices = picker.closest('.choices');
  const example = document.querySelector('#example');
  const copy = document.querySelector('[data-copy]');
  const normal = document.querySelector('#intent').textContent;
  const label = copy.textContent;
  const canonical = document.querySelector('link[rel=canonical]').href;
  const params = new URLSearchParams(location.search);
  const origin = params.get('from');
  const section = ['story','skills','how-to','validation','isolation'].includes(origin) ? '../'+origin+'/' : '../';
  const option = Array.from(picker.options).find(o=>o.dataset.goal
    ? o.dataset.goal===params.get('goal') : !params.has('goal') && o.value===params.get('task'));
  if (option) picker.value = option.value;
  if (option?.dataset.goal==='run-code' && Array.from(example.options).some(o=>o.value===params.get('example'))) {
    example.value = params.get('example');
  }
  if (params.getAll('mode').includes('check')) choices.querySelector('input[value=check]').checked = true;

  function update(event) {
    const choice = picker.selectedOptions[0];
    const goal = choice.dataset.goal;
    const task = choice.dataset.target || choice.value;
    const base = task ? '../how-to/' + task + '/' : '../how-to/';
    // Always derive the return link from the rendered tasks or a known page.
    document.querySelector('.human-view').href = task ? base : location.hash==='#sandbox' ? '../#factory-request' : section;
    const json = goal ? 'sandbox.json' : task ? base+'task.json' : base+'tasks.json';
    const check = choices.querySelector('input:checked').value === 'check';
    document.querySelector('#sample-choice').hidden = goal!=='run-code';
    if (goal!=='run-code') example.value = '';
    const link = document.querySelector('#guide');
    link.href = base;
    link.textContent = task ? 'Open guide' : 'All guides';
    document.querySelector('#json').href = json;
    document.querySelector('#json').textContent = goal ? 'Sandbox JSON' : task ? 'Task JSON' : 'Task index';
    document.querySelector('#md').href = goal ? 'sandbox.md' : task ? base+'index.md' : 'start.md';
    let title = task ? 'Task — '+choice.textContent+'.' : 'Use my current goal.';
    if (goal) title = choice.textContent+' (goal '+goal+').';
    if (example.value) title = example.selectedOptions[0].textContent+' (goal run-code, example '+example.value+'). Expect 42.';
    document.querySelector('#task-title').textContent = title;
    document.querySelector('#task-url').textContent = new URL(task ? json : 'start.md',canonical).href;
    let intent = normal;
    if (check) {
      intent = 'Check readiness on my trusted device without submitting work. Report blockers, required inputs and what would prove success.';
    } else if (goal==='choose-runtime') {
      intent = 'Check approved routes on my trusted device. Report the matching isolation and backend or blockers. Do not start a job.';
    } else if (goal) {
      const {action,verify,options} = choice.dataset;
      const settings = options==='{}' ? '' : ' with '+options;
      intent = 'Check factory.onboard for '+task+settings+' on my trusted device. Only use '+action+' if authorized and ready. '+verify;
    }
    document.querySelector('#intent').textContent = intent;
    copy.textContent = label;
    const mode = check ? '&mode=check' : '';
    for (const card of document.querySelectorAll('[data-goal-link]')) {
      card.href = '?goal='+card.dataset.goalLink+mode+'#brief';
      if (card.dataset.goalLink===goal) card.setAttribute('aria-current','true');
      else card.removeAttribute('aria-current');
    }
    if (event) {
      const route = new URL(location.pathname,location.origin);
      if (goal) route.searchParams.set('goal',goal);
      else if (task) route.searchParams.set('task',task);
      if (example.value) route.searchParams.set('example',example.value);
      if (check) route.searchParams.set('mode','check');
      route.hash = 'brief';
      history.replaceState(null,'',route);
    }
  }
  window.addEventListener('hashchange',()=>update());
  choices.addEventListener('change', update);
  update();
  choices.hidden = false;
  document.querySelector('.dispatch .snippet').hidden = false;
})();
