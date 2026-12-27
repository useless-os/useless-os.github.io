// Shared primary links. Each page can also have a local table of contents.
const destinations = [
  ['#start', 'Get started', 'rocket'],
  ['how-to/', 'How-tos', 'path'],
  ['skills/', 'Skills', 'toolbox'],
  ['#demo', 'Demo', 'terminal'],
  ['#deploy', 'Factory', 'chip'],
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
  return `<header class="topbar">
  <div class="wrap head">
    <a class="brand" href="${base || '#'}" aria-label="Useless OS home"><img width="188" height="50" src="${base}assets/logo-banner.svg" alt="Useless OS"></a>
    <nav aria-label="Main" class="menu">${links.join('\n')}${icon('paw', 'paw')}</nav>
    <a class="github" href="${source}">GitHub <span aria-hidden="true">↗</span></a>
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
