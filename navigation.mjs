// Shared primary links. Each page can also have a local table of contents.
const destinations = [
  ['#start', 'Get started', 'rocket'],
  ['how-to/', 'How-tos', 'path'],
  ['skills/', 'Skills', 'toolbox'],
  ['#demo', 'Demo', 'terminal'],
  ['#deploy', 'Factory', 'chip'],
  ['#factory-request', 'Sandbox', 'sandbox'],
  ['isolation/', 'Isolation', 'home'],
  ['validation/', 'Validation', 'lens'],
  ['#docs', 'Docs', 'book']
];

const source = 'https://github.com/rpgeeganage/useless_os';

export function siteHeader(base, route) {
  const icon = (name, type = 'icon') =>
    `<svg class="menu-${type}" aria-hidden="true" viewBox="0 0 44 40"><use href="${base}assets/menu.svg#${name}"/></svg>`;
  const links = destinations.map(([path, label, name]) => {
    const current = route === path ? ' aria-current="page"' :
      route.startsWith(path) ? ' aria-current="true"' : '';
    return `<a href="${base}${path}"${current}>${icon(name)}<span>${label}</span></a>`;
  });
  const guide = /^how-to\/([a-z0-9-]+)\/$/.exec(route);
  const context = guide ? '?task='+guide[1]+'#brief' : route ? '?from='+route.slice(0,-1) : '';
  const view = route==='agents/'
    ? `<a class="view-switch human-view" href="${base}">${icon('book','reader')}Human view</a>`
    : `<a class="view-switch agent-view" href="${base}agents/${context}"><svg class="agent-face" aria-hidden="true" viewBox="0 0 32 30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M16 10V5"/><circle cx="16" cy="4" r="2.4" fill="#ff843f"/>
            <rect x="1.5" y="14" width="29" height="8" rx="3" fill="#fff9ee"/>
            <rect x="5" y="9" width="22" height="18" rx="6" fill="#ff9d58"/>
            <path d="M11 15v3m10-3v3m-7 3q2 2 4 0"/>
          </svg>Agent view</a>`;
  return `<header class="topbar">
  <div class="wrap head">
    <a class="brand" href="${base || '#'}" aria-label="Useless OS home"><img width="188" height="50" src="${base}assets/logo-banner.svg" alt="Useless OS"></a>
    <nav aria-label="Main" class="menu">${links.join('\n')}${icon('paw', 'paw')}</nav>
    <div class="view-links">
      ${view}
      <a class="github" href="${source}">GitHub <span aria-hidden="true">↗</span></a>
    </div>
  </div>
</header>`;
}

export function siteFooter(base) {
  return `<footer class="site-end"><div class="wrap foot">
    <a class="brand" href="${base || '#'}"><img src="${base}assets/logo-banner.svg" alt="Useless OS home" width="160" height="43"></a>
    <div><a href="${base}agents/">For agents</a><a href="${base}story/">Why Useless?</a><a href="${base}#testing">Help test</a><a href="${source}/releases/latest">Latest release</a><a href="${source}/issues">Issues</a><a href="https://github.com/useless-os">Organization</a><a href="${base}LICENSE.txt">Non-commercial license</a></div>
  </div></footer>`;
}

export function withNavigation(markup, base, route) {
  return markup.replace('<!-- navigation -->', siteHeader(base, route))
    .replace('<!-- footer -->', siteFooter(base));
}
