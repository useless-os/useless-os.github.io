// Keep normal anchors, browser history and keyboard navigation intact.
(() => {
  const menu = document.querySelector('.topbar .menu');
  const paw = menu?.querySelector('.menu-paw');
  if (!paw || !window.requestAnimationFrame) return;

  const sections = Array.from(menu.querySelectorAll('a[href^="#"]'), link => ({
    link, section: document.getElementById(link.hash.slice(1))
  })).filter(item => item.section);
  const page = menu.querySelector('a[aria-current]');
  const view = document.querySelector('.topbar .agent-view');
  const sandbox = document.querySelector('#factory-request');
  const sandboxStart = document.getElementById('openshell') || sandbox;
  let active;
  let hover;
  let scheduled = false;

  function update() {
    scheduled = false;
    const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
    const line = Math.min(Math.max(180,menu.getBoundingClientRect().bottom + 30), window.innerHeight / 2);
    const inSandbox = sandbox && !bottom && sandboxStart.getBoundingClientRect().top <= line &&
      sandbox.getBoundingClientRect().bottom > line;
    const current = sections.find(item => {
      if (inSandbox) return item.section === sandbox;
      if (bottom) return item.link.hash === '#docs';
      const start = item.section.getBoundingClientRect();
      const end = item.link.hash === '#deploy' ? document.getElementById('continuity')?.getBoundingClientRect() : start;
      return start.top <= line && (end || start).bottom > line;
    })?.link;
    if (active !== current) {
      active?.removeAttribute('aria-current');
      active = current;
      if (view && sandbox) view.href = inSandbox ? 'agents/#sandbox' : 'agents/';
      active?.setAttribute('aria-current', 'location');
    }

    const link = menu.querySelector('a:focus-visible') || hover || active || page;
    if (!link?.offsetWidth || link.getAttribute('href') === 'story/') {
      paw.classList.remove('visible');
      return;
    }
    const center = link.offsetLeft + link.offsetWidth / 2;
    const width = paw.getBoundingClientRect().width;
    const x = Math.min(center + width * .68, menu.offsetWidth - width);
    paw.style.setProperty('--paw-x', x + 'px');
    paw.style.setProperty('--paw-y', link.offsetTop + 'px');
    paw.classList.add('visible');
  }
  function schedule() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(update);
    }
  }
  for (const link of menu.querySelectorAll('a')) {
    link.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch') return;
      hover = link;
      schedule();
    });
    link.addEventListener('pointerleave', () => {
      hover = null;
      schedule();
    });
  }
  menu.addEventListener('focusin', schedule);
  menu.addEventListener('focusout', schedule);
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  document.fonts?.ready.then(schedule);
  if (window.ResizeObserver) new ResizeObserver(schedule).observe(document.querySelector('main'));
  schedule();
})();
