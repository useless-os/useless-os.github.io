import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

// Index source metadata only. Skill instructions are never run or injected as HTML.
export function buildSkills({source, client, releaseTag, read, write, escape, inline, styles, navigation}) {
  assert(client, 'Pass the reviewed client checkout after the release checkout');
  const revision = execFileSync('git', ['rev-parse','HEAD'], {cwd:client,encoding:'utf8'}).trim();
  assert.match(revision, /^[a-f0-9]{40}$/);
  const readClient = path => readFileSync(join(client, path),'utf8');
  assert(readClient('scripts/assemble_core.py').includes('def assemble('));
  const file = name => readFileSync('library/' + name, 'utf8');
  const base = 'https://github.com/rpgeeganage/useless_os/blob/';
  const repo = base + releaseTag + '/';
  const clientRepo = base + revision + '/';
  const list = (folder,root=source) => readdirSync(join(root, folder), {withFileTypes:true})
    .filter(item => item.isDirectory()).map(item => item.name).sort();
  const catalog = [];
  const paths = new Map();
  function add(path, group, kind, category) {
    const content = group === 'client' ? readClient(path) : read(path);
    const meta = content.match(/^---\r?\nname: ([a-z0-9-]+)\r?\ndescription: ([^\r\n]+)\r?\n/);
    assert(meta, 'Review frontmatter in ' + path);
    const [,name,description] = meta;
    assert(path === 'SKILL.md' || path.endsWith('/' + name + '/SKILL.md'), 'Mismatched skill ' + name);
    assert(!paths.has(name), 'Duplicate skill ' + name);
    paths.set(name, (group === 'client' ? clientRepo : repo) + path);
    catalog.push({name, description, group, kind, category});
  }

  const entry = readClient('SKILL.md');
  add('SKILL.md', 'client', 'Client', 'Setup');
  const clients = list('skills',client);
  const releaseClients = list('skills');
  const afterRelease = clients.filter(name => !releaseClients.includes(name));
  assert.deepEqual(afterRelease,['build-docker','build-images','download-release','pull-core'],
    'Check which image skills ship with the release');
  const order = [...entry.matchAll(/\]\(skills\/([a-z0-9-]+)\/SKILL\.md\)/g)].map(m => m[1]);
  assert.deepEqual([...new Set(order)].sort(), clients, 'Review the client skill routing table');
  for (const name of new Set(order)) add('skills/' + name + '/SKILL.md', 'client', 'Client',
    afterRelease.includes(name) ? 'Images' : 'Setup');
  const clientCount = catalog.length;
  const groups = {
    'Start a conversation': 'Conversation',
    'Find and manage files': 'Files',
    'Investigate the machine': 'Diagnostics',
    'Remember and schedule': 'Memory & scheduling',
    'Use the desktop and network': 'Desktop & network',
    'Manage the development environment': 'Development',
    'Work with a companion': 'Companion devices'
  };
  const indexed = [];
  for (const category of read('docs/SKILLS.md').split(/^### /m).slice(1)) {
    const title = category.split('\n',1)[0].trim();
    const label = groups[title];
    assert(label, 'New skills section to review: ' + title);
    for (const match of category.matchAll(/\]\(\.\.\/trusted\/skills\/([a-z0-9-]+)\/SKILL\.md\)/g)) {
      indexed.push(match[1]);
      add('trusted/skills/' + match[1] + '/SKILL.md','device','Device',label);
    }
  }
  assert.deepEqual(indexed.sort(),list('trusted/skills'),'Signed skill sources and guide disagree');
  const entries = catalog.map(({name,description,group,kind,category}) => `
    <li data-group="${group}" data-category="${escape(category)}">
      <a href="${paths.get(name)}" class="recipe">
        <span class="recipe-meta">${kind} · ${escape(category)}</span>
        <strong>${name}<svg class="icon small" aria-hidden="true"><use href="#out"/></svg></strong>
        <span>${escape(description)}</span>
      </a>
    </li>`).join('');
  const filters = ['Setup','Images',...Object.values(groups)].map(label => '<option>' + escape(label) + '</option>').join('');
  const homeStyles = styles.replaceAll('url("assets/', 'url("../assets/');
  const page = file('index.html')
    .replace('<!-- styles -->', () => inline('style',homeStyles + '\n' + file('style.css')))
    .replace('<!-- script -->', () => inline('script',file('app.js') + '\n' + navigation))
    .replace('<!-- entries -->', () => entries)
    .replace('<!-- categories -->', () => filters)
    .replaceAll('@@release@@', releaseTag)
    .replaceAll('@@repo@@', repo)
    .replaceAll('@@client@@', clientRepo)
    .replaceAll('@@short@@', revision.slice(0,7))
    .replaceAll('@@total@@', String(catalog.length))
    .replaceAll('@@clients@@', String(clientCount))
    .replaceAll('@@device@@', String(indexed.length))
    .replace(/@@skill:([a-z0-9-]+)@@/g, (_,name) => {
      assert(paths.has(name), 'Missing workflow skill ' + name);
      return paths.get(name);
    });
  assert(!page.includes('@@'), 'Unknown skill page placeholder');
  write('skills/index.html', page);
  console.log('Indexed',clientCount,'client skills at',revision,'and',indexed.length,'device skills in',releaseTag);
  return {total:catalog.length,clients:clientCount,devices:indexed.length,revision};
}
