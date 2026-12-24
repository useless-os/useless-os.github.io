const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');

const root = process.env.SITE_DIR || 'dist';
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const app = 'https://useless-os.github.io/';
function mount(t, example) {
  const frame = example !== undefined;
  const errors = [];
  const log = new VirtualConsole();
  log.on('jsdomError', error => errors.push(error.message));
  const dom = new JSDOM(read(frame ? 'console/index.html' : 'index.html'), {
    url: app + (frame ? 'console/index.html?case=' + example : ''),
    runScripts: 'outside-only', virtualConsole: log
  });
  t.after(() => { dom.window.close(); assert.deepEqual(errors, []); });
  dom.window.eval(read(frame ? 'console/demo.js' : 'app.js'));
  const document = dom.window.document;
  const ids = Array.from(document.querySelectorAll('[id]'), n => n.id);
  assert.equal(ids.length, new Set(ids).size);
  return selector => {
    const node = document.querySelector(selector);
    assert.ok(node, 'Missing ' + selector);
    return node;
  };
}

test('public page points to a real source checkout and a sandboxed preview', t => {
  const find = mount(t);
  assert.match(find('main').textContent, /agent-native/i);
  assert.match(find('a[href$="SKILL.md"]').href, /\/v0\.1\.2\/SKILL.md$/);
  assert.equal(find('#demo iframe').getAttribute('sandbox'), 'allow-scripts');
  assert.equal(find('#demo iframe').src, app + 'console/index.html?case=27');
  for (const link of find('body').querySelectorAll('a[href^="#"]')) {
    if (link.hash) find(link.hash);
  }
  for (const id of ['28', 'note', '27']) {
    find('[data-task="' + id + '"]').click();
    assert.equal(find('#demo iframe').src, app + 'console/index.html?case=' + id);
    assert.equal(find('[data-task][aria-pressed="true"]').dataset.task, id);
  }
  find('[data-path="delegate"]').click();
  assert.match(find('#request').textContent, /A2A/);
  find('[data-path="direct"]').click();
  assert.match(find('#request').textContent, /A2C/);
  find('#pet').click();
  assert.ok(find('#reaction').textContent.length);
});

test('guide index is searchable and resets to six starting points', t => {
  const find = mount(t);
  const box = find('#query');
  const index = find('#guides');
  const search = term => {
    box.value = term;
    box.dispatchEvent(new box.ownerDocument.defaultView.Event('input'));
    return Array.from(index.querySelectorAll('a:not([hidden])'), a => a.href);
  };
  assert.ok(index.children.length >= 22);
  assert.ok(search('approval').length);
  assert.ok(search('backup').some(href => href.endsWith('STATE.md')));
  assert.ok(search('evaluation').some(href => href.endsWith('ONLINE_EVAL.md')));
  assert.equal(search('not-in-the-catalog').length, 0);
  assert.equal(find('#no-results').hidden, false);
  assert.equal(search('').length, 6);
});

test('copy prompt includes approval and readback', async t => {
  const find = mount(t);
  const button = find('#copy-prompt');
  let copied = '';
  button.ownerDocument.defaultView.navigator.clipboard = {writeText: async text => { copied = text; }};
  button.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(copied, find('#prompt-text').textContent);
  assert.match(copied, /wait for my approval/);
  assert.match(copied, /read it back/);
  assert.match(button.textContent, /Copied/);
});

for (const [id, file, answer] of [
  ['27', 'report-27.txt', 'disk full while saving'],
  ['28', 'missing-28.txt', 'unknown'],
  ['note', 'treats.txt', 'Top shelf, behind the oats.']
]) {
  test('console example ' + id + ' shows the correct file and can replay', t => {
    const find = mount(t, id);
    const body = find('body');
    assert.equal(body.querySelectorAll('input[type=password], iframe, #login, #secret-form').length, 0);
    assert.equal(body.querySelectorAll('.tab:enabled').length, 2);
    assert.equal(find('#prompt').readOnly, true);
    assert.match(read('console/index.html'), /connect-src 'none'/);
    assert.doesNotMatch(read('console/demo.js'), /\/api\/|fetch\(|memory\.write|memory\.find/);
    if (id === '27') {
      assert.match(find('#source-lines').textContent, /camera restored/);
      assert.match(find('#source-lines').textContent, /disk full/);
    }
    if (id === '28') assert.doesNotMatch(find('#source-lines').textContent, /disk/);
    find('#send').click();
    assert.ok(find('.msg.agent').textContent.includes(file));
    find('#tab-files').click();
    assert.equal(body.dataset.tab, 'files');
    assert.equal(find('[data-name].is-on').dataset.name, file);
    assert.ok(find('#source-lines').textContent.includes(answer));
    if (id !== 'note') {
      find('[data-name$=".log"]').click();
      assert.ok(find('#source-lines').textContent.includes('abort'));
      find('[data-name="' + file + '"]').click();
      assert.ok(find('#source-lines').textContent.includes(answer));
    }
    find('#tab-talk').click();
    assert.equal(body.dataset.tab, 'talk');
    find('#send').click();
    assert.equal(body.querySelectorAll('.msg.agent').length, 0);
  });
}
