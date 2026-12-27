'use strict';
const filters = document.querySelector('.filters');
if (filters) {
  filters.hidden = false;
  const controls = filters.querySelectorAll('button');
  const links = document.querySelectorAll('[data-category]');
  const search = filters.querySelector('input');
  const empty = document.querySelector('.no-guides');
  const index = [...links].map(link => [link, (link.textContent+' '+link.dataset.topics).toLowerCase()]);
  let category = 'All';
  function show() {
    const terms = search.value.toLowerCase().trim().split(/\s+/);
    let total = 0;
    for (const control of controls) control.setAttribute('aria-pressed', String(control.dataset.filter === category));
    for (const [link, words] of index) {
      link.hidden = (category !== 'All' && category !== link.dataset.category) || !terms.every(word=>words.includes(word));
      if (!link.hidden) total++;
    }
    empty.hidden = total !== 0;
    filters.querySelector('[role=status]').textContent = total + (total===1?' guide':' guides');
  }
  for (const control of controls) control.addEventListener('click', () => {
    category = control.dataset.filter;
    show();
  });
  search.addEventListener('input', show);
  empty.querySelector('button').addEventListener('click', () => {
    category = 'All';
    search.value = '';
    show();
    search.focus();
  });
  show();
}
for (const button of document.querySelectorAll('[data-copy]')) {
  const code = button.closest('.snippet').querySelector('code');
  const label = button.textContent;
  let timer;
  button.hidden = false;
  button.addEventListener('click', async () => {
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = 'Copied ✓';
    } catch {
      const selection = window.getSelection();
      selection.selectAllChildren(code);
      button.textContent = 'Selected · copy manually';
    }
    timer = setTimeout(() => { button.textContent = label; }, 3000);
  });
}
const links = [...document.querySelectorAll('aside nav a')];
if (links.length) {
  const sections = links.map(a => document.querySelector(a.hash));
  function track() {
    let index = 0;
    sections.forEach((s,i) => { if (s.getBoundingClientRect().top < innerHeight * .34) index = i; });
    links.forEach((a,i) => {
      if (i === index) a.setAttribute('aria-current','step');
      else a.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll',track,{passive:true});
  track();
}
