import {withNavigation} from './navigation.mjs';
import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { join } from 'node:path';

// Index source metadata only. Skill instructions are never run or injected as HTML.
export function buildSkills({source, client, repo, read, write, escape, inline, styles, navigation}) {
  assert(client, 'Pass the reviewed client checkout after the release checkout');
  const readClient = path => readFileSync(join(client, path),'utf8');
  assert(readClient('scripts/assemble_core.py').includes('def assemble('));
  const file = name => readFileSync('library/' + name, 'utf8');
  const list = (folder,root=source) => readdirSync(join(root, folder), {withFileTypes:true})
    .filter(item => item.isDirectory()).map(item => item.name).sort();
  const released = list('trusted/skills');
  const deviceSkills = list('trusted/skills', client);
  assert(released.every(name => deviceSkills.includes(name)), 'Review the removed device skills');
  assert.deepEqual(deviceSkills.filter(name => !released.includes(name)),
    ['build-worker','check-factory-job','diagnose-factory','inspect-patch','operate-program','repair-project','run-sandbox','solve-python'], 'Review device skills added on main');
  const catalog = [];
  const paths = new Map();
  function add(path, group, kind, category) {
    const content = readClient(path);
    const meta = content.match(/^---\r?\nname: ([a-z0-9-]+)\r?\ndescription: ([^\r\n]+)\r?\n/);
    assert(meta, 'Review frontmatter in ' + path);
    const [,name,description] = meta;
    assert(path === 'SKILL.md' || path.endsWith('/' + name + '/SKILL.md'), 'Mismatched skill ' + name);
    assert(!paths.has(name), 'Duplicate skill ' + name);
    if (group === 'device') {
      if (!released.includes(name)) kind += ' · Main only';
      else if (content !== read(path)) kind += ' · Updated on main';
    }
    paths.set(name, repo + path);
    const raw_url = 'https://raw.githubusercontent.com/rpgeeganage/useless_os/main/' + path;
    catalog.push({name, description, group, kind, category, source_url:repo+path, raw_url});
  }

  const entry = readClient('SKILL.md');
  add('SKILL.md', 'client', 'Client', 'Setup');
  // The setup skill usually lives beside the checkout. Resolve its links when
  // read over HTTP, preserving the instruction to use a reviewed checkout.
  write('SKILL.md',entry.replace(/\]\(([^)]+)\)/g, (_,path)=>{
    const url = new URL(path,repo);
    assert(url.href.startsWith(repo),'Review setup skill link '+path);
    readClient(path.split('#')[0]);
    return ']('+url.href+')';
  }));
  const clients = list('skills',client);
  const releaseClients = list('skills');
  const afterRelease = clients.filter(name => !releaseClients.includes(name));
  assert.deepEqual(afterRelease,['agent-deployment','build-docker','build-images','check-isolation','download-release','factory-observability','factory-preflight','github-issue','incident-intake','pull-core','software-factory','verify-change'],
    'Review the client skills added since the latest release');
  const order = [...entry.matchAll(/\]\(skills\/([a-z0-9-]+)\/SKILL\.md\)/g)].map(m => m[1]);
  assert.deepEqual([...new Set(order)].sort(), clients, 'Review the client skill routing table');
  const factory = new Set(['software-factory','check-isolation','factory-observability','factory-preflight','github-issue','incident-intake','verify-change']);
  for (const name of new Set(order)) add('skills/' + name + '/SKILL.md', 'client', 'Client',
    factory.has(name) ? 'Factory' : name === 'agent-deployment' ? 'Deployment' : afterRelease.includes(name) ? 'Images' : 'Setup');
  const clientCount = catalog.length;
  const groups = {
    'Run the software factory': 'Factory',
    'Start a conversation': 'Conversation',
    'Find and manage files': 'Files',
    'Investigate the machine': 'Diagnostics',
    'Remember and schedule': 'Memory & scheduling',
    'Use the desktop and network': 'Desktop & network',
    'Manage the development environment': 'Development',
    'Work with a companion': 'Companion devices'
  };
  const indexed = [];
  for (const category of readClient('docs/SKILLS.md').split(/^### /m).slice(1)) {
    const title = category.split('\n',1)[0].trim();
    const label = groups[title];
    assert(label, 'New skills section to review: ' + title);
    for (const match of category.matchAll(/\]\(\.\.\/trusted\/skills\/([a-z0-9-]+)\/SKILL\.md\)/g)) {
      indexed.push(match[1]);
      add('trusted/skills/' + match[1] + '/SKILL.md','device','Device',label);
    }
  }
  assert.deepEqual(indexed.sort(),deviceSkills,'Signed skill sources and guide disagree');
  const entries = catalog.map(({name,description,group,kind,category}) => `
    <li data-group="${group}" data-category="${escape(category)}">
      <a href="${paths.get(name)}" class="recipe">
        <span class="recipe-meta">${kind} · ${escape(category)}</span>
        <strong>${name}<svg class="icon small" aria-hidden="true"><use href="#out"/></svg></strong>
        <span>${escape(description)}</span>
      </a>
    </li>`).join('');
  const filters = ['Setup','Images','Deployment',...Object.values(groups)].map(label => '<option>' + escape(label) + '</option>').join('');
  const homeStyles = styles.replaceAll('url("assets/', 'url("../assets/');
  const page = withNavigation(file('index.html'), '../', 'skills/')
    .replace('<!-- styles -->', () => inline('style',homeStyles + '\n' + file('style.css')))
    .replace('<!-- script -->', () => inline('script',file('app.js') + '\n' + navigation))
    .replace('<!-- entries -->', () => entries)
    .replace('<!-- categories -->', () => filters)
    .replaceAll('@@repo@@', repo)
    .replaceAll('@@total@@', String(catalog.length))
    .replaceAll('@@clients@@', String(clientCount))
    .replaceAll('@@released@@', String(released.length))
    .replaceAll('@@device@@', String(indexed.length))
    .replace(/@@skill:([a-z0-9-]+)@@/g, (_,name) => {
      assert(paths.has(name), 'Missing workflow skill ' + name);
      return paths.get(name);
    });
  assert(!page.includes('@@'), 'Unknown skill page placeholder');
  write('skills/index.html', page);
  console.log('Indexed',clientCount,'client skills and',indexed.length,'device skills.');
  return {entries:catalog,total:catalog.length,clients:clientCount,devices:indexed.length};
}
