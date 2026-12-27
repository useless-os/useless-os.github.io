// Keep normal anchors, browser history and keyboard navigation intact.
(() => {
  // Only preserve reviewed goal IDs, known examples and the read-only flag.
  const view = document.querySelector('.topbar .agent-view');
  const param = new URLSearchParams(location.search);
  const checkOnly = param.getAll('mode').includes('check');
  const guide = document.querySelector('.agent-brief');
  const variant = JSON.parse(guide?.dataset.goals || '[]').find(item=>item.goal===param.get('goal'));
  if (view && (checkOnly || variant)) {
    const destination = new URL(view.href);
    const query = destination.searchParams;
    const sample = param.get('example');
    if (variant) {
      query.delete('task');
      query.set('goal',variant.goal);
      if (variant.goal==='run-code' && sample && guide.dataset.samples.split(' ').includes(sample)) {
        query.set('example',sample);
      }
    }
    if (checkOnly) query.set('mode','check');
    view.href = destination.href;
    if (guide) {
      const spec = variant || JSON.parse(guide.dataset.spec);
      const brief = briefFor(spec,checkOnly,query.get('example') || '');
      guide.querySelector('.snippet span').textContent = checkOnly ? 'Check access only' : spec.title;
      guide.querySelector('.snippet pre code').textContent = brief.text;
    }
  }
  if (checkOnly) for (const link of document.querySelectorAll('[data-monitor]')) {
    const target = new URL(link.href);
    target.searchParams.set('mode','check');
    link.href = target.href;
  }
  const menu = document.querySelector('.topbar .menu');
  const paw = menu?.querySelector('.menu-paw');
  if (!paw || !window.requestAnimationFrame) return;

  const sections = Array.from(menu.querySelectorAll('a[href^="#"]'), link => ({
    link, section: document.getElementById(link.hash.slice(1))
  })).filter(item => item.section);
  const page = menu.querySelector('a[aria-current]');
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
      if (view && sandbox) {
        const demo = current?.hash==='#demo';
        const params = new URLSearchParams();
        if (demo) params.set('from','demo');
        if (checkOnly) params.set('mode','check');
        view.href = 'agents/'+(params.size?'?'+params:'')+(demo?'#monitoring':inSandbox?'#sandbox':'');
      }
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
