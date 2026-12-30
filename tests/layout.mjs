// Gate Pages deployments on the published artifact, including the actual sandbox policy.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

mkdirSync('checks', {recursive: true});
const browser = await chromium.launch({executablePath: process.env.CHROME_BIN});
try {
  for (const width of [1440, 390, 320, 768, 1024, 3204]) {
    const page = await browser.newPage({viewport: {width, height: 940}, reducedMotion: 'reduce'});
    const errors = [];
    page.setDefaultTimeout(8000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', event => { if (event.type() === 'error') errors.push(event.text()); });
    try {
      await page.goto('http://127.0.0.1:8080/');
      await page.evaluate(() => document.fonts.ready);
      const capture = async (selector, name) => {
        if (width === 1440 || width === 390) {
          await page.locator(selector).screenshot({path: 'checks/' + name + '-' + width + '.png'});
        }
      };
      const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
      const menuFits = () => page.locator('.topbar .menu a:visible').evaluateAll(links =>
        links.length === 9 && links.every(link =>
          link.offsetWidth >= 44 && link.offsetHeight >= 44 && link.querySelector('span').getClientRects().length === 1 &&
          link.querySelector('use').getBBox().width > 0));
      const pawFollows = href => page.waitForFunction(target => {
        const link = document.querySelector('.menu a[href="' + target + '"]').getBoundingClientRect();
        const paw = document.querySelector('.menu-paw.visible')?.getBoundingClientRect();
        const offset = paw && paw.left - (link.left + link.width / 2);
        return paw && Math.abs(paw.top - link.top) < 11 && offset >= 0 && offset < paw.width;
      }, href);
      await capture('.hero', 'hero');
      assert.ok(await fits(), 'Homepage overflows at ' + width);
      assert.ok(await page.locator('#reaction').evaluate(tag => {
        const line = tag.getBoundingClientRect();
        const hero = tag.closest('.hero').getBoundingClientRect();
        const actions = document.querySelector('.actions').getBoundingClientRect();
        return line.top >= hero.top && line.right <= hero.right &&
          (line.left > actions.right || line.top > actions.bottom);
      }), 'Dog sticker overlaps the buttons or header at ' + width);
      assert.ok(await page.locator('#pet img').evaluate(img => {
        const dog = img.getBoundingClientRect();
        const area = img.closest('.art').getBoundingClientRect();
        return img.naturalWidth > 0 && Math.abs(dog.height - dog.width) < 1 &&
          dog.bottom <= area.bottom + 2 && getComputedStyle(img).objectFit === 'contain';
      }), 'Incomplete dog at ' + width);
      const probes = width === 1440 ?
        [320,340,360,361,366,375,396,476,500,501,551,620,621,660,661,760,761,901,970,971,981,1050,1051,1150,1151,1081,1131,1221,1261,1280,1281,1366,width] : [width];
      for (const probe of probes) {
        if (probes.length > 1) await page.setViewportSize({width:probe,height:940});
        assert.ok(await page.locator('.pitch .button').evaluateAll(
          choices => choices.length === 2 && Math.abs(choices[0].offsetTop - choices[1].offsetTop) < 5),
          'Hero actions wrap at ' + probe);
        assert.ok(await menuFits(), 'Missing drawing, wrapped label or short tap target at ' + probe);
        assert.ok(await page.locator('.head').evaluate(head => {
          const nav = head.querySelector('nav').getBoundingClientRect();
          const repo = head.querySelector('.github').getBoundingClientRect();
          const box = head.getBoundingClientRect();
          const view = head.querySelector('.view-switch').getBoundingClientRect();
          const brand = head.querySelector('.brand img').getBoundingClientRect();
          return nav.left >= box.left - 1 && Math.max(nav.right,repo.right) <= box.right + 1 &&
            brand.right <= view.left && Math.abs(brand.top + brand.height/2 - view.top - view.height/2) < 2 &&
            repo.top === view.top && view.height >= 44 && repo.height >= 44 && view.right < repo.left &&
            (nav.right <= view.left || nav.top >= repo.bottom);
        }), 'Header links exceed their container at ' + probe);
        assert.ok(await fits(), 'Homepage overflows at ' + probe);
        assert.ok(await page.locator('.field-links a').evaluateAll(links =>
          links.length === 8 && links.every(link => {
            const label = document.createRange();
            label.selectNodeContents(link.lastChild);
            return link.offsetHeight >= 44 && link.querySelector('svg').getBBox().width > 0 &&
              label.getClientRects().length === 1 && link.scrollWidth <= link.clientWidth;
          })), 'Missing illustration, wrapped label or small guide target at ' + probe);
      }
      await capture('.head','navigation');
      assert.ok(await page.locator('.topbar a[href="how-to/"]').isVisible());
      await capture('.field-call','tasks');
      const shortcuts = page.locator('.field-links a');
      await shortcuts.first().focus();
      await page.keyboard.press('Tab');
      assert.ok(await shortcuts.nth(1).evaluate(link =>
        link.matches(':focus-visible') && getComputedStyle(link).outlineStyle !== 'none'));
      await shortcuts.nth(1).blur();
      await page.locator('.menu a[href="#demo"]').hover();
      await pawFollows('#demo');
      await capture('.head','nav-hover');
      await page.mouse.move(0,0);
      await page.locator('.menu a[href="skills/"]').focus();
      await page.keyboard.press('Tab');
      await pawFollows('#demo');
      await page.keyboard.press('Shift+Tab');
      await pawFollows('skills/');
      await page.locator('.menu a[href="skills/"]').blur();
      await page.locator('.menu-paw.visible').waitFor({state:'hidden'});
      await page.locator('.story-note img').scrollIntoViewIfNeeded();
      await page.locator('.story-note img').evaluate(img=>img.decode());
      await capture('.story-note','story-note');
      await page.locator('.story-note>a').click();
      await page.locator('#conversation').waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(async () => { await Promise.all([...document.images].map(img=>img.decode())); });
      assert.equal(new URL(page.url()).pathname,'/story/');
      assert.ok(await fits(),'Story overflows at ' + width);
      assert.ok(await menuFits(),'Story menu at ' + width);
      await capture('.head','nav-story');
      await capture('.story-cover','story-title');
      await capture('.turn.creator:first-child','story-creator');
      await capture('.last-word','story-credit');
      for (const selector of ['.file-path','.other-ideas']) {
        await page.locator(selector + ' summary').click();
        assert.ok(await page.locator(selector + ' li').first().isVisible());
        assert.ok(await fits(),'Expanded story overflows at ' + width);
      }
      await capture('.turn:has(#technical)','story-answer');
      await capture('.endnote','story-end');
      await page.locator('.endnote .primary').click();
      await page.locator('#demo iframe').waitFor();
      assert.equal(new URL(page.url()).hash, '#demo');
      await page.locator('.menu a[href="#demo"][aria-current="location"]').waitFor();
      await page.locator('.head a[href="#start"]').click();
      await page.mouse.move(0,0);
      await page.locator('.menu a[href="#start"][aria-current="location"]').waitFor();
      await pawFollows('#start');
      assert.ok(await page.evaluate(() => document.getElementById('start').getBoundingClientRect().top >=
        document.querySelector('.topbar').getBoundingClientRect().bottom), 'Menu covers section at ' + width);
      if (width === 1440 || width === 390) {
        // A locator screenshot can scroll a sticky menu back to its original
        // position. Capture the visible viewport without changing the section.
        const bar = await page.locator('.topbar').boundingBox();
        const y = await page.evaluate(() => scrollY);
        await page.screenshot({path:'checks/nav-active-' + width + '.png',
          clip:{x:0,y:0,width,height:Math.ceil(bar.y + bar.height)}});
        assert.equal(await page.evaluate(() => scrollY),y);
        assert.ok(await page.locator('.menu a[href="#start"]').evaluate(link =>
          link.getAttribute('aria-current') === 'location' &&
          new DOMMatrix(getComputedStyle(link.querySelector('span'),'::before').transform).a === 1 &&
          getComputedStyle(document.querySelector('.menu-paw')).opacity === '1'));
        await page.emulateMedia({reducedMotion:'no-preference'});
        await page.locator('.menu a[href="#demo"]').click();
        await page.mouse.move(0,0);
        await page.locator('.menu a[href="#demo"][aria-current="location"]').waitFor();
        await pawFollows('#demo');
        await page.emulateMedia({reducedMotion:'reduce'});
        await page.locator('.menu a[href="#start"]').click();
        await page.locator('.menu a[href="#start"][aria-current="location"]').waitFor();
      }
      for (const id of ['image-task','log-task','eval-task','pair-task']) {
        await page.locator('[aria-controls="' + id + '"]').click();
        await page.locator('#' + id + ' .starter-text').waitFor();
        assert.equal(await page.locator('[data-copy-task]:visible').count(),1);
        assert.ok(await fits(),'Starter task overflows at ' + width);
        if (id === 'pair-task') await capture('#start','start');
      }
      const agentView = page.getByRole('link',{name:'Agent view',exact:true});
      assert.ok(await agentView.evaluate(link=>link.offsetHeight>=44),'Agent link too small at '+width);
      await agentView.click();
      await page.locator('#setup-request').waitFor();
      await page.locator('[aria-controls=paired]').click();
      await page.locator('#request').waitFor();
      assert.equal(new URL(page.url()).pathname,'/agents/');
      assert.ok(await page.locator('#how-to-use .instructions').isVisible());
      await page.locator('.human-view').click();
      await page.locator('.menu a[href="#factory-request"]').click();
      await page.locator('.menu a[href="#factory-request"][aria-current=location]').waitFor();
      assert.equal(await page.locator('.menu [aria-current]').count(),1);
      await page.locator('.agent-view').click();
      await page.locator('#sandbox-title').waitFor();
      assert.equal(new URL(page.url()).hash,'#sandbox');
      await page.locator('.human-view').click();
      await page.locator('#request-title').waitFor();
      assert.equal(new URL(page.url()).hash,'#factory-request');
      await page.locator('.pitch a[href="skills/"]').click();
      await page.locator('#flow').waitFor();
      await page.goto('http://127.0.0.1:8080/');
      await page.getByRole('link', {name:'Try a sample task'}).click();
      assert.equal(new URL(page.url()).hash, '#demo');
      const frame = page.frameLocator('#demo iframe');
      const consoleFrame = await (await page.locator('#demo iframe').elementHandle()).contentFrame();
      for (const [key, text] of [['27','disk full while saving'], ['28','unknown'], ['note','behind the oats']]) {
        if (key !== '27') await page.locator('[data-task="' + key + '"]').click();
        await consoleFrame.waitForURL(url => url.searchParams.get('case') === key);
        await frame.locator('#status-text').filter({hasText:'ready'}).waitFor();
        assert.ok(await frame.locator('.shell').evaluate(node => getComputedStyle(node).display === 'grid'));
        if (key === '27') {
          await page.locator('#demo iframe').evaluate(frame => frame.scrollIntoView({block:'center'}));
          await frame.locator('#send').click({trial:true});
          await frame.locator('#device-state').filter({hasText:'Simulation'}).waitFor();
          await frame.locator('#prompt').waitFor();
          assert.ok(await frame.locator('#prompt').evaluate(el => el.clientWidth > 100 && el.clientHeight > 15));
          assert.ok(await consoleFrame.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1));
          if (width === 1440 || width === 390) {
            // Capture the composed viewport. An element-only screenshot can omit the sandboxed frame.
            await page.screenshot({path:'checks/console-' + width + '.png'});
          }
        }
        await frame.locator('#send').click();
        await frame.locator('.msg.agent').waitFor();
        await frame.locator('#tab-files').click();
        await frame.locator('#source-lines').filter({hasText:text}).waitFor();
        await frame.locator('#tab-factory').click();
        await frame.locator('#panel-factory').waitFor();
        if (key==='27') {
          await frame.locator('#factory-quick').waitFor();
          assert.equal(new URL(await page.locator('.agent-view').evaluate(link=>link.href)).searchParams.get('from'),'demo');
          assert.ok(await page.locator('#monitoring').evaluate(node=>node.scrollWidth<=node.clientWidth+1));
          if (width===1440 || width===390 || width===320) await page.screenshot({path:'checks/monitor-'+width+'.png'});
          await frame.locator('[data-view=export]').click();
          await frame.locator('#job-report').filter({hasText:'Provisioning retries'}).waitFor();
          await frame.locator('[data-view=delivery]').click();
          await frame.locator('#delivery-list').filter({hasText:'Maintenance paused'}).waitFor();
          await frame.locator('#delivery-window summary').click();
          await frame.locator('#program-window summary').click();
          await frame.locator('#program-outcomes').filter({hasText:'0.004800'}).waitFor();
          await frame.locator('#program-timeline button').click();
          await frame.locator('#job-report').filter({hasText:'fix-refunds'}).waitFor();
          await frame.locator('#job-window summary').click();
          assert.ok(await frame.locator('#runtime-history').evaluate(node=>node.scrollWidth<=node.clientWidth+1));
          assert.equal(await frame.locator('#runtime-samples li').count(),2);
          await frame.locator('[data-view=work]').click();
          await frame.locator('#job-report').filter({hasText:'Tests only'}).waitFor();
        }
        await frame.locator('[data-jobs=attention]').click();
        await frame.locator('#job-report').filter({hasText:'broken-suite'}).waitFor();
        assert.ok(await frame.locator('#panel-factory').evaluate(node=>node.scrollWidth<=node.clientWidth+1));
        await frame.locator('#tab-talk').click();
        await frame.getByLabel('Replay example').click();
      }
      await capture('#monitoring','monitoring-guides');
      for (const mode of ['direct', 'delegate']) {
        await page.locator('[data-path="' + mode + '"]').click();
        assert.equal(await page.locator('#journey').getAttribute('data-mode'), mode);
        await capture('#paths', mode);
        assert.ok(await fits(), 'Diagram page overflows at ' + width);
        assert.ok(await page.locator('#paths').evaluate(node => node.scrollWidth <= node.clientWidth + 1),
          'Diagram content clipped at ' + width);
      }
      await page.locator('.pitch a[href="#factory-request"]').click();
      assert.ok(await page.locator('#request-title').evaluate(node =>
        node.getBoundingClientRect().top >= document.querySelector('.topbar').getBoundingClientRect().bottom - 1
      ), 'Sticky header covers sandbox heading at ' + width);
      for (const language of ['node','go','rust','python']) {
        await page.locator('#languages input[value="'+language+'"]').check();
        assert.ok(await fits(),language+' request overflow at '+width);
        assert.ok(await page.locator('#languages label').evaluateAll(items =>
          items.every(item=>item.offsetHeight>=44 && item.scrollWidth<=item.clientWidth+1)));
      }
      await page.evaluate(()=>document.querySelector('#openshell').scrollIntoView());
      assert.ok(await page.locator('#openshell-title').evaluate(node =>
        node.getBoundingClientRect().top >= document.querySelector('.topbar').getBoundingClientRect().bottom - 1
      ), 'Sticky header covers runtime heading at ' + width);
      for (const [section, choices] of [
        ['idea', ['ask-agent', 'ask-files', 'ask-health', 'ask-jobs']],
        ['openclaw', ['claw-read','claw-save','claw-check']],
        ['workflow',['first-fix','repaired']],
        ['delivery',['run-preparation','run-queue','run-checks','run-rollback']],
        ['deploy', ['board', 'server']],
        ['continuity', ['service-write','service-retry','service-restore','service-upgrade']],
        ['openshell', ['tests-pass', 'tests-fail']],
        ['factory-request', ['resident-job', 'external-job']]
      ]) {
        for (const id of choices) {
          const control = page.locator('[aria-controls="' + id + '"]');
          await control.click();
          await page.locator('#' + id).waitFor();
          assert.equal(await control.getAttribute('aria-pressed'), 'true');
          assert.equal(await page.locator('#' + section + ' [aria-pressed=true]').count(), 1);
          assert.ok(await fits(), id + ' causes overflow at ' + width);
          const node = page.locator('#' + section);
          await node.locator('img:visible').evaluateAll(images => Promise.all(images.map(img => img.decode())));
          if (choices[0] === id || id === 'server' || id === 'repaired' || id === 'tests-fail' || id === 'external-job') await capture(
            section === 'openshell' && width < 800 ? '.build-example' : '#' + section,
            choices[0] === id ? section : id);
        }
      }
      for (const id of ['investigate','resume','space','audit','alert-review','container','vm','iso','pi']) {
        await page.locator('[aria-controls="' + id + '"]').click();
        await page.locator('#' + id).waitFor();
        assert.ok(await fits(), id + ' causes horizontal scroll at ' + width);
        if (['investigate','container','pi'].includes(id)) {
          await capture(id === 'investigate' ? '#uses' : '#platforms', id);
        }
      }
      assert.ok(await page.locator('#container').isHidden());
      await page.locator('[aria-controls="space"]').click();
      await page.locator('[data-platform="container"]').click();
      await page.locator('#docker-command').waitFor();
      assert.ok(await page.locator('#platforms img').evaluateAll(
        logos => logos.length === 5 && logos.every(item => item.complete && item.naturalWidth > 0)));
      await page.getByRole('checkbox', {name:/Restart the computer/}).check();
      await capture('#testing', 'testing');
      const issue = new URL(await page.locator('#report-test').getAttribute('href'));
      assert.ok(issue.searchParams.get('body').includes('What happened'));
      assert.ok(issue.searchParams.get('body').includes('read a saved note'));
      assert.ok(!issue.searchParams.get('body').includes('Boot the live ISO'));
      await page.locator('[aria-controls="alert-review"]').click();
      await page.locator('#alert-review a').click();
      await page.locator('#review').waitFor();
      await page.evaluate(() => document.fonts.ready);
      assert.ok(await menuFits(),'Skills menu at ' + width);
      await page.locator('.menu a[href="../skills/"][aria-current="page"]').waitFor();
      await page.mouse.move(0,0);
      await pawFollows('../skills/');
      assert.equal(await page.locator('.shelf-links a').count(),4);
      await capture('.shelf-head','skills');
      await capture('#flow','review');
      await capture('#builds','coverage');
      for (const flow of ['prepare','setup','read','evaluate','handoff','review']) {
        await page.locator('[aria-controls="' + flow + '"]').click();
        await page.locator('#' + flow).waitFor();
        assert.ok(await fits(),'Skill workflow overflows at ' + width);
        assert.equal(await page.locator('#' + flow + ' .sketch').count(),4);
        assert.ok(await page.locator('#' + flow + ' .sketch use').evaluateAll(
          drawings => drawings.every(item => item.getBBox().width > 0)), 'Missing workflow drawing');
      }
      await page.locator('#more').click();
      assert.equal(await page.locator('.recipes li:visible').count(),24);
      await page.locator('[data-kind="client"]').click();
      await page.locator('#category').selectOption({label:'Images'});
      assert.equal(await page.locator('.recipes li:visible').count(),4);
      await capture('#catalog','catalog');
      await page.locator('[data-kind="device"]').click();
      await page.locator('#find').fill('read-file');
      await page.locator('.recipe strong').filter({hasText:'read-file'}).first().waitFor();
      await page.locator('#clear').click();
      assert.equal(await page.locator('.recipes li:visible').count(),12);
      assert.ok(await fits(),'Skill results overflow at ' + width);
      await page.locator('#review a[href="../#alert-review"]').click();
      await page.locator('#alert-review').waitFor();
      await page.locator('#platforms a[href="skills/#prepare"]').click();
      await page.locator('#prepare').waitFor();
      await page.goto('http://127.0.0.1:8080/validation/');
      await page.evaluate(()=>document.fonts.ready);
      assert.ok(await fits(),'Validation tracker overflow at '+width);
      await capture('.field-intro','validation');
      await capture('#runtime-coverage','coverage');
      await page.locator('[data-scope="Open"]').click();
      assert.equal(await page.locator('article[data-state="Passed"]:visible').count(),0);
      assert.ok(await page.locator('#physical-hardware').isVisible());
      await page.locator('.topbar a[href="../isolation/"]').click();
      await page.evaluate(()=>document.fonts.ready);
      for (const choice of ['managed','container','gateway','gvisor','microvm']) {
        await page.locator('[aria-controls="route-'+choice+'"]').click();
        assert.equal(await page.locator('.boundary:visible').count(),1);
        assert.ok(await page.locator('#route-'+choice).isVisible());
        assert.ok(await fits(),'Isolation page overflow at '+width);
      }
      await capture('.field-intro','isolation');
      await capture('#choose','route');
      await page.locator('footer a[href="../agents/"]').click();
      await page.evaluate(()=>document.fonts.ready);
      assert.ok(await fits() && await menuFits(),'Handoff at '+width);
      await capture('.field-intro','agent-handoff');
      await page.locator('[aria-controls=paired]').click();
      assert.equal(await page.locator('#task').inputValue(),'');
      await page.locator('#task').selectOption('storage');
      assert.match(await page.locator('#request').textContent(),/storage\/task.json/);
      await page.locator('input[value=check]').check();
      assert.match(await page.locator('#request').textContent(),/without submitting work/);
      assert.ok(await fits(),'Task brief overflow at '+width);
      await page.locator('[data-goal-link=run-code]').click();
      await page.locator('#example').selectOption('go');
      assert.ok(await page.locator('input[value=check]').isChecked());
      assert.match(await page.locator('#request').textContent(),/Go.*sandbox\.json/s);
      assert.ok(await fits(),'Code brief overflow at '+width);
      await capture('#sandbox','sandbox-tasks');
      await page.locator('.topbar a[href="../how-to/"]').click();
      await page.evaluate(()=>document.fonts.ready);
      assert.ok(await fits(),'How-to index overflow at ' + width);
      await capture('.field-intro','field');
      const search = page.getByRole('searchbox', {name:'Find guides by task, skill or API'});
      await search.fill('factory.rollout backup');
      assert.ok(await page.locator('[href="backup/"]').isVisible());
      await search.fill('PostgreSQL');
      assert.ok(await page.locator('[href="storage/"]').isVisible());
      await capture('.filters','task-search');
      await search.fill('absent-action');
      await page.locator('.no-guides button').click();
      await page.locator('[data-filter="Inspect"]').click();
      assert.equal(await page.locator('[data-category]:visible').count(),11);
      assert.ok(await page.locator('[href="infra-review/"]').isVisible());
      const destinations = await page.locator('[data-category]').evaluateAll(cards=>cards.map(c=>c.href));
      for (const url of destinations) {
        await page.goto(url);
        await page.evaluate(()=>document.fonts.ready);
        assert.ok(await fits(),url+' overflow at '+width);
        assert.ok(await menuFits(),url+' menu at '+width);
        assert.ok(await page.locator('.topbar [aria-current=true][href="../../how-to/"]').isVisible());
        if (url.endsWith('/service/')) {
          await page.locator('a[href="#step-1"]').click();
          await page.waitForFunction(() => {
            const top = document.getElementById('step-1').getBoundingClientRect().top;
            return top >= document.querySelector('.topbar').getBoundingClientRect().bottom - 1 && top < innerHeight;
          });
        }
        assert.ok(await page.locator('.drawing use').evaluate(s=>s.getBBox().width>0));
        if (url.endsWith('/metrics/')) await capture('.field-intro','metrics');
        if (url.endsWith('/program/')) await capture('.field-intro','program');
        if (url.endsWith('/repair/')) {
          await capture('.field-intro','howto');
          await capture('.agent-brief','agent-brief');
          await page.locator('a[href="#step-1"]').click();
          await capture('#step-1','howto-body');
        }
      }
      await page.goto('http://127.0.0.1:8080/#verification');
      await page.locator('.proof-tasks summary').click();
      assert.ok(await fits(),'Workflow links overflow at '+width);
      await page.locator('.proof-primary').click();
      assert.match(await page.locator('#request').innerText(),/private-check.*without submitting work/s);
      await page.locator('.proof-tasks summary').click();
      await page.locator('[data-workflow="pr-check"]').click();
      assert.match(await page.locator('#request').innerText(),/pr-check.*without submitting work/s);
      await page.locator('.human-view').click();
      assert.match(page.url(),/how-to\/pr-check\/\?mode=check/);
      assert.match(await page.locator('.agent-brief pre').innerText(),/without submitting work/);
      assert.deepEqual(errors, []);
      console.log('Passed', width, 'px');
    } catch (error) {
      console.error(width, errors);
      await page.screenshot({path: 'checks/failure-' + width + '.png'});
      throw error;
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
