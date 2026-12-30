import {verification,verificationPanel} from './verification.mjs';
import {walkthrough} from './monitoring.mjs';
import {readFileSync} from 'node:fs';
import {siteHeader,siteFooter} from '../navigation.mjs';
import {goals,examples,sandboxTopics} from './sandbox.mjs';
import {briefFor,briefSpec} from './brief.mjs';
import {site,onboarding,scopeHint} from './catalog.mjs';

export function buildHandoff({write,tasks,escape,styles,inline,navigation,repo,monitor}) {
  const file = path => readFileSync(path,'utf8');
  const css = styles + file('how-to/style.css') + file('agents/style.css') + file('agents/monitoring.css') + file('agents/verification.css');
  const spec = (id,goal) => escape(JSON.stringify(briefSpec(id,tasks[id],scopeHint(tasks[id].onboard_scope),goal,goals[goal])));
  const choices = Object.entries(tasks).map(([slug,task])=>
    `<option value="${slug}" data-task-id="${slug}" data-spec="${spec(slug)}" data-inputs="${escape(task.inputs)}" data-topics="${escape([task.client,task.device,sandboxTopics(slug),...task.actions].join(' '))}">${escape(task.title)}</option>`).join('');
  const options = Object.entries(goals).map(([id,g])=>
    `<option value="goal-${id}" data-goal="${id}" data-spec="${spec(g.task,id)}" data-inputs="${escape(g.inputs)}" data-target="${g.task}" data-action="${g.action}" data-verify="${escape(g.verify)}" data-options="${escape(JSON.stringify(g.options))}">${escape(g.title)}</option>`).join('');
  const samples = Object.entries(examples).map(([id,example])=>
    `<option value="${id}">6 × 7 in ${example.label}</option>`).join('');
  const cards = Object.entries(goals).map(([id,g])=>
    `<a href="../how-to/${g.task}/" data-goal-link="${id}">
      <svg aria-hidden="true" viewBox="0 0 44 40"><use href="../assets/menu.svg#${g.icon}"/></svg>
      <span><strong>${escape(g.title)}</strong>${escape(g.summary)}</span><b aria-hidden="true">→</b>
    </a>`).join('');
  const links = [
    ['path','Agent directory','index.json','Choose a task and find its device checks.'],
    ['book','Markdown guide list','../llms.txt','Read one guide at a time, without the page layout.'],
    ['rocket','Task index','../how-to/tasks.json','Match inputs, skills and actions across all guides.'],
    ['toolbox','Skill catalog','../skills/index.json','Find the client or resident skill for the job.'],
    ['lens','Private verification','verification.json','Check a proposed fix and inspect the verdict.'],
    ['chip','Documentation','../docs/index.json','Find setup instructions and API references.'],
    ['lens','Validation results','../validation/checks.json','Separate local results from pending field trials.']
  ];
  const resources = links.map(([icon,label,url,summary])=>`<a href="${url}" type="${url.endsWith('.txt')?'text/plain':'application/json'}">
    <svg aria-hidden="true" viewBox="0 0 44 40"><use href="../assets/menu.svg#${icon}"/></svg>
    <span><strong>${label}</strong>${summary}</span><b aria-hidden="true">→</b></a>`).join('');
  const script = [briefFor.toString(), navigation, file('how-to/app.js'), file('agents/picker.js')].join('\n');
  write('agents/index.html',`<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Agent view · Useless OS</title>
<meta name="description" content="Give your agent a goal to complete and verify on a trusted device. Find Useless OS tasks, skills, documentation and validation results in JSON and Markdown.">
<link rel="canonical" href="${site}agents/">
<link rel="alternate" type="application/json" href="${site}agents/index.json">
<link rel="icon" href="../assets/logo.svg" type="image/svg+xml">
<link rel="preload" as="font" type="font/woff2" crossorigin href="../assets/bricolage.woff2">
${inline('style',css.replaceAll('url("assets/', 'url("../assets/'))}</head>
<body><a class="skip" href="#main">Skip to content</a>
${siteHeader('../','agents/')}
<main class="wrap" id="main">
<section class="field-intro handoff">
  <div id="how-to-use"><div class="eyebrow"><i class="marker"></i>Agent view · Experimental on main</div>
    <h1>Give your agent <br><em>a goal.</em></h1>
    <h2>How to use Agent view</h2>
    <ol class="instructions">
      <li><a href="#before-you-start">Choose your connection.</a> Pair an external agent once. A resident agent can use its authorized session.</li>
      <li><strong>Pick a task and scope.</strong> Choose <strong>Check access only</strong> to see what’s available without running a job. <a href="?task=first-run&amp;mode=check#brief">Try a first job check.</a></li>
      <li><strong>Click Copy brief</strong> and paste it into your chat. Replace the bracketed goal and add the requested inputs there. Choose <strong>Complete the task</strong> for authorized work on your paired device.</li>
    </ol>
    <blockquote class="goal-sample">“Use Useless OS to run my approved project’s tests and report failures. Don’t install it.”</blockquote>
    <div class="task-links"><a class="button" href="start.md" type="text/markdown">Agent instructions <span>→</span></a><a href="index.json" type="application/json">Directory · JSON</a></div>
    <a data-proof href="?goal=check-fix#verification">Check a proposed fix →</a>
    <a class="sandbox-jump" href="#sandbox"><svg aria-hidden="true" viewBox="0 0 44 40"><use href="../assets/menu.svg#terminal"/></svg>Browse sandbox tasks <span aria-hidden="true">↓</span></a>
  </div>
  <section id="brief" class="dispatch" aria-labelledby="brief-heading">
    <div class="dispatch-head" id="before-you-start"><img alt="" src="../assets/test-box.svg" width="89" height="78">
      <div><div class="eyebrow">Before you start</div><h2 id="brief-heading">Do you have a paired device?</h2></div>
    </div>
    <div class="dispatch-body">
      <p class="compatibility"><strong>Factory tasks need a <a href="${onboarding.setup_url}">build from main</a>.</strong> The <a href="https://github.com/rpgeeganage/useless_os/releases/latest">latest release</a> predates the software factory.</p>
      <div class="connection" role="group" aria-labelledby="brief-heading" hidden>
        <button type="button" aria-pressed="false" aria-controls="paired">Yes, show tasks</button>
        <button type="button" aria-pressed="false" aria-controls="pairing">No, help me pair</button>
      </div>
      <div id="paired" hidden>
        <div class="choices">
          <label for="task">Task<select id="task"><option value="">Use my current goal</option><optgroup label="Private verification"><option value="goal-check-fix" data-goal="check-fix" data-target="${verification.target}" data-spec="${escape(JSON.stringify(verification))}">${verification.title}</option></optgroup><optgroup label="Sandbox tasks">${options}</optgroup><optgroup label="All guides">${choices}</optgroup></select></label>
          <label id="sample-choice" hidden for="example">Code<select id="example"><option value="">Use my supplied code</option>${samples}</select></label>
          <p class="needs"><strong>Required inputs</strong> <span id="inputs"></span></p>
          <fieldset><legend>Scope of work</legend>
            <label><input type="radio" name="mode" value="complete" checked>Complete the task</label>
            <label><input type="radio" name="mode" value="check">Check access only</label>
          </fieldset>
        </div>
        <div class="snippet">
          <div><span>Task brief</span><button type="button" aria-live="polite" data-copy hidden>Copy brief</button></div>
          <pre tabindex="0" aria-live="polite"><code id="request"><span id="goal-line"></span>
<span id="task-title">Use my current goal.</span> Read <span id="task-url">${site}agents/start.md</span>
<span id="input-line"></span>
<span id="intent"></span></code></pre>
        </div>
        <div class="formats"><a id="guide" href="../how-to/">All guides</a><a id="json" href="../how-to/tasks.json" type="application/json">Task index</a><a id="md" href="start.md" type="text/markdown">Markdown</a></div>
      </div>
      <div id="pairing">
        <ol class="pair-steps">
          <li><a href="${onboarding.setup_url}">Prepare a device</a> or ask the owner for an existing device address. Check that it’s trusted.</li>
          <li><a href="${onboarding.pairing_url}">Request pairing</a> from the agent’s client. Keep its credentials on that client.</li>
          <li>Have the owner <a href="${onboarding.approval_url}">approve on the device</a>. <a href="${onboarding.verify_url}">Reconnect and verify</a> with the same profile, then choose <strong>Yes, show tasks</strong>.</li>
        </ol>
        <div class="snippet">
          <div><span>Pairing brief</span><button type="button" aria-live="polite" data-copy hidden>Copy setup</button></div>
          <pre tabindex="0"><code id="setup-request">Help me pair with my trusted Useless OS device. Read ${site}agents/start.md
Use my existing profile or ask for the verified device address. Request pairing if authorized and wait for owner approval. Check access only. Do not install software or start a job.</code></pre>
        </div>
      </div>
      <noscript>Send your goal and scope with the <a href="start.md">agent instructions</a>. <a href="../how-to/">Browse tasks</a> or <a href="sandbox.md">read the sandbox guide</a>.</noscript>
      <p class="brief-help">This page only prepares instructions. Keep code and keys off this site. <a href="#how-to-use">How to use Agent view</a></p>
    </div>
  </section>
</section>
${verificationPanel(escape,tasks,true)}
${walkthrough(monitor,true)}
<section class="report" id="sample-report" aria-labelledby="report-title">
  <div><div class="eyebrow"><i class="marker"></i>Sample final report</div>
  <h2 id="report-title">What comes back?</h2>
  <p>For a request to add 12, 7 and 5, the agent should check the sum you expect. A readiness check only reports access and blockers.</p></div>
  <dl>
    <div><dt>Result</dt><dd>24</dd></div>
    <div><dt>Job name</dt><dd><code>sum-three</code></dd></div>
    <div><dt>Verification</dt><dd>Completed. Output matched the expected 24.</dd></div>
    <div><dt>Cleanup</dt><dd>Clear. The sandbox was removed.</dd></div>
    <div><dt>Blockers</dt><dd>None</dd></div>
  </dl>
</section>
<section id="sandbox" class="resources sandbox-goals" aria-labelledby="sandbox-title">
  <div class="eyebrow"><i class="marker"></i>Sandbox tasks</div>
  <h2 id="sandbox-title">What does your code need?</h2>
  <p>Choose a task for a resident or paired agent. Your code and keys stay off this site.</p>
  <div>${cards}</div>
  <nav class="formats" aria-label="Sandbox resources"><a href="sandbox.json" type="application/json">Sandbox goals · JSON</a><a href="sandbox.md" type="text/markdown">Sandbox guide · Markdown</a><a href="../isolation/">Isolation options</a></nav>
</section>
<section class="boundary" aria-labelledby="trust">
  <h2 id="trust">Where the work happens</h2>
  <p class="trials">Check the <a href="../validation/#onboarding-and-reliability">onboarding results</a> and the <a href="${onboarding.trial_url}">three-agent trial protocol</a>. Scripted checks alone cannot establish independent onboarding.</p>
  <ol>
    <li><h3>Read the public task</h3><p>Use the <a href="task.schema.json" type="application/schema+json">task schema</a> to check its format. This site never needs a token, a private URL or your code.</p></li>
    <li><h3>Ask the trusted device</h3><p>Use the <a href="../SKILL.md" type="text/markdown">setup skill</a> with a <a href="${repo}docs/AGENT_SETUP.md">verified profile</a>. Check <code>GET /a2c/tools</code> and <code>factory.onboard</code> as that caller. Stop if access or isolation differs.</p></li>
    <li><h3>Verify the outcome</h3><p>For authorized work, keep the original job name. Reconnect for <a href="../how-to/evidence/">evidence</a> and cleanup. A pending result means the task is unfinished.</p></li>
  </ol>
</section>
<section class="resources" aria-labelledby="resources"><div class="eyebrow"><i class="marker"></i>JSON and Markdown</div>
  <h2 id="resources">Read only what you need.</h2>
  <div>${resources}</div>
</section>
</main>
${siteFooter('../')}
${inline('script',script)}</body></html>`);
}
