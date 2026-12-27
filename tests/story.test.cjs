const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {JSDOM} = require('jsdom');

const origin = 'https://useless-os.github.io';
function page(t, route) {
  const file = join(process.env.SITE_DIR || 'dist',route,'index.html');
  const dom = new JSDOM(readFileSync(file,'utf8'),{url:origin+route});
  t.after(()=>dom.window.close());
  return dom.window.document;
}

test('story is an edited, attributed conversation, readable without scripts', t => {
  const doc = page(t,'/story/');
  assert.equal(doc.querySelector('link[rel=canonical]').href,origin + '/story/');
  assert.equal(doc.querySelector('meta[property="og:url"]').content,origin + '/story/');
  assert.equal(doc.querySelectorAll('script,iframe,form').length,0);
  assert.match(doc.querySelector('.story-cover p').textContent,/edited for length and clarity/);
  assert.deepEqual(Array.from(doc.querySelectorAll('.speaker small'),item=>item.textContent),
    ['How it started','AI model · CTO perspective','AI model · Entrepreneur perspective','What I wanted to learn']);
  const profile = doc.querySelector('.creator.last-word .signature a');
  assert.equal(profile.textContent,'@rpgeeganage');
  assert.equal(profile.href,'https://github.com/rpgeeganage');
  assert.equal(doc.body.textContent.match(/@rpgeeganage/g)?.length,1);
  assert.doesNotMatch(doc.documentElement.outerHTML,/\b(?:ruwan|geeganage)\b/i);
  assert.doesNotMatch(page(t,'/').documentElement.outerHTML,/\bruwan\b/i);
  assert.equal(doc.querySelectorAll('.bets li').length,3);
  assert.equal(doc.querySelectorAll('.other-ideas li').length,7);
  assert.equal(doc.querySelectorAll('.file-path li').length,3);
  assert.match(doc.querySelector('style').textContent,/url\("\.\.\/assets\/bricolage\.woff2"\)/);
  assert.doesNotMatch(doc.documentElement.outerHTML,/@@|\/Users\/|\/private\/tmp\//);
  const ids = Array.from(doc.querySelectorAll('[id]'),element=>element.id);
  assert.equal(ids.length,new Set(ids).size);
  for (const label of doc.querySelectorAll('[aria-labelledby]')) {
    assert.ok(doc.getElementById(label.getAttribute('aria-labelledby')));
  }
});

test('both public pages lead to the story and all local return links resolve', t => {
  const routes = new Map(['/','/skills/','/story/','/agents/','/how-to/','/isolation/','/validation/'].map(route=>[route,page(t,route)]));
  const link = origin + '/story/';
  assert.equal(routes.get('/').querySelector('nav a[href="story/"]').href,link);
  assert.equal(routes.get('/').querySelector('main > #docs + .story-note:last-child > a').href,link);
  assert.equal(routes.get('/skills/').querySelector('.foot a[href="../story/"]').href,link);
  const story = routes.get('/story/');
  for (const anchor of story.querySelectorAll('a[href]')) {
    const url = new URL(anchor.href);
    if (anchor.matches('.creator .signature a')) {
      assert.equal(url.href,'https://github.com/rpgeeganage');
      continue;
    }
    if (url.origin !== origin) {
      if (url.href==='https://github.com/useless-os' || url.href==='https://github.com/rpgeeganage/useless_os/issues') continue;
      assert.match(url.href,/^https:\/\/github\.com\/rpgeeganage\/useless_os(?:$|\/blob\/main\/|\/releases\/latest$)/);
    } else if (url.pathname !== '/LICENSE.txt') {
      const target = routes.get(url.pathname);
      assert.ok(target,anchor.href);
      if (url.hash) assert.ok(target.getElementById(url.hash.slice(1)),anchor.href);
    }
  }
  assert.equal(story.querySelector('.endnote .primary').href,origin+'/#demo');
  for (const img of story.images) {
    const name = new URL(img.src).pathname;
    assert.ok(readFileSync(join(process.env.SITE_DIR || 'dist',name)).length > 0);
  }
});
