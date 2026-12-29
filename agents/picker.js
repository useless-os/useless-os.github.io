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
    const proof = goal==='check-fix';
    const json = proof ? 'verification.json' : goal ? 'sandbox.json' : task ? base+'task.json' : base+'tasks.json';
    const check = choices.querySelector('input:checked').value === 'check';
    find('#sample-choice').hidden = goal!=='run-code';
    if (goal!=='run-code') example.value = '';
    const context = new URLSearchParams();
    if (goal) context.set('goal',goal);
    if (example.value) context.set('example',example.value);
    if (check) context.set('mode','check');
    const query = context.size ? '?'+context.toString() : '';
    const human = proof ? '../' : task ? base : location.hash==='#sandbox' ? '../' : section;
    const demo = !task && (location.hash==='#monitoring' || origin==='demo');
    find('.human-view').href = human+query+(proof?'#verification':demo?'#demo':!task && location.hash==='#sandbox' ? '#factory-request' : '');
    for (const link of document.querySelectorAll('[data-monitor]')) {
      link.href='?'+link.dataset.monitor+(check?'&mode=check':'')+'#brief';
    }
    for (const link of document.querySelectorAll('[data-proof]')) {
      const dest = new URL(link.href);
      if (check || link.hasAttribute('data-readiness')) dest.searchParams.set('mode','check');
      else dest.searchParams.delete('mode');
      link.href = dest.href;
    }
    find('#guide').href = proof ? '../'+query+'#verification' : base+query;
    find('#guide').textContent = task ? 'Open guide' : 'All guides';
    find('#json').href = json;
    find('#json').textContent = proof ? 'Verification JSON' : goal ? 'Sandbox JSON' : task ? 'Task JSON' : 'Task index';
    find('#md').href = proof ? 'verification.md' : goal ? 'sandbox.md' : task ? base+'index.md' : 'start.md';

    const spec = JSON.parse(choice.dataset.spec || 'null') || {
      url:new URL('start.md',canonical).href,inputs:'The result you want, the intended target and how to verify success.'
    };
    const brief = briefFor(spec,check,example.value);
    find('#inputs').textContent = brief.needed;
    find('#input-line').textContent = brief.required;
    find('#goal-line').textContent = brief.heading;
    find('#task-title').textContent = brief.task;
    find('#task-url').textContent = brief.url;
    find('#intent').textContent = brief.intent;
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
