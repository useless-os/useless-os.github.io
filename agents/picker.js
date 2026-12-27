// The goal stays in the caller's conversation. No private inputs on this site.
(() => {
  const picker = document.querySelector('#task');
  const choices = picker.closest('.choices');
  const copy = document.querySelector('[data-copy]');
  const normal = document.querySelector('#intent').textContent;
  const label = copy.textContent;
  const canonical = document.querySelector('link[rel=canonical]').href;
  function update() {
    const choice = picker.selectedOptions[0];
    const task = choice.value;
    const base = task ? '../how-to/' + task + '/' : '../how-to/';
    const json = task ? base+'task.json' : base+'tasks.json';
    const link = document.querySelector('#guide');
    link.href = base;
    link.textContent = task ? 'Open guide' : 'All guides';
    document.querySelector('#json').href = json;
    document.querySelector('#json').textContent = task ? 'Task JSON' : 'Task index';
    document.querySelector('#md').href = task ? base+'index.md' : 'start.md';
    document.querySelector('#task-title').textContent = task ? 'Task — '+choice.textContent+'.' : 'Use my current goal.';
    document.querySelector('#task-url').textContent = new URL(task ? json : 'start.md',canonical).href;
    document.querySelector('#intent').textContent = choices.querySelector('input:checked').value === 'complete'
      ? normal : 'Check readiness on my trusted device without submitting work. Report blockers, required inputs and what would prove success.';
    copy.textContent = label;
  }
  choices.addEventListener('change', update);
  choices.hidden = false;
  update();
})();
