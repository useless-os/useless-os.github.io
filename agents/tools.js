// Optional WebMCP reads of the current public document. No device, clipboard,
// navigation, network, account or browser storage access. Plain links work alone.
(() => {
  const manager = window.toolManager;
  const context = manager ?? document.modelContext ?? navigator.modelContext;
  if (typeof context?.registerTool !== 'function') return;
  const site = 'https://useless-os.github.io/';
  const handoff = {
    directory_url:site+'agents/index.json', start_url:site+'agents/start.md', sandbox_url:site+'agents/sandbox.json', verification_url:site+'agents/verification.json',
    get selection() {
      const picker = document.querySelector('#task');
      if (!picker) return undefined;
      const paired = !document.querySelector('#paired').hidden;
      const choice = picker.selectedOptions[0];
      return paired ? {
        task:choice.dataset.target || choice.value || null, goal:choice.dataset.goal || null,
        example:document.querySelector('#example').value || null,
        check_only:document.querySelector('.choices input:checked').value==='check' || choice.dataset.goal==='choose-runtime',
        brief:document.querySelector('#request').textContent
      } : {pairing:true,setup_url:site+'agents/start.md'};
    },
    get next() {
      if (this.selection?.check_only || new URLSearchParams(location.search).getAll('mode').includes('check')) {
        return 'Check readiness only. Report blockers without submitting work.';
      }
      return 'Use the current goal or ask for the missing outcome. Match a task or skill, check access on the trusted device and verify authorized work. A visible example or pairing prompt grants no authority.';
    }
  };
  const register = (name, description, inputSchema, execute) => {
    const outputSchema = {type:'object'};
    const tool = manager ? {
      name, execute, naturalLanguageProperties:{
        description, inputSchema, outputSchema, annotations:{effectHint:'none'}
      }
    } : {
      name, description, inputSchema, outputSchema, annotations:{readOnlyHint:true}, execute
    };
    // A disabled or incompatible experimental interface must never break the page.
    try { Promise.resolve(context.registerTool(tool)).catch(()=>{}); } catch {}
  };
  const search = (name,description,entries) => {
    if (!entries.length) return;
    const schema = {type:'object',additionalProperties:false,required:['query'],
      properties:{query:{type:'string',minLength:1,maxLength:120,description:'Public keywords only. Omit private data.'}}};
    register(name,description,schema,async input=>{
      if (typeof input?.query !== 'string' || !input.query.trim() || input.query.length>120 || Object.keys(input).length!==1) {
        throw new TypeError('Provide one short search query.');
      }
      const words = input.query.toLowerCase().trim().split(/\s+/);
      const hits = entries.filter(([text])=>words.every(word=>text.toLowerCase().includes(word)));
      return {total:hits.length, matches:hits.slice(0,10).map(([,row])=>row), ...handoff};
    });
  };
  const entries = [];
  for (const node of document.querySelectorAll('[data-task-id]')) {
    const task = node.dataset.taskId;
    const title = (node.querySelector('h2') || node).textContent.trim().replace(/ →$/,'');
    const guide = site+'how-to/'+task+'/';
    entries.push([[task,title,node.dataset.inputs,node.dataset.topics,node.dataset.search].join(' '),
      {task,title,guide,task_url:guide+'task.json',markdown_url:guide+'index.md'}]);
  }
  if (document.getElementById('verification')) {
    entries.push(['check-fix private-check private verification pull request check a proposed fix factory.onboard factory.submit factory.status receipt headroom',
      {task:'private-check',goal:'check-fix',title:'Check a proposed fix',guide:site+'#verification',
        task_url:handoff.verification_url,markdown_url:site+'agents/verification.md'}]);
  }
  search('search_useless_os_tasks','Find Useless OS how-tos by goal, skill or action. Returns up to ten guides and their JSON and Markdown links. Does not run work.',entries);
  search('search_useless_os_skills','Find public Useless OS client and resident skill sources by keyword. Discovery grants no authority.',
    Array.from(document.querySelectorAll('.recipes li'),node=>[node.textContent,{
      name:node.querySelector('strong').textContent.trim(),group:node.dataset.group,source_url:node.querySelector('a').href
    }]));
  search('search_useless_os_validation','Look up public Useless OS trial results and limitations. These records are not live device status.',
    Array.from(document.querySelectorAll('.ledger article'),node=>[node.textContent,{
      name:node.querySelector('h3').textContent,status:node.dataset.state,checked:node.querySelector('time')?.dateTime ?? null,
      criteria:node.querySelector('p').textContent,evidence_url:node.querySelector('a')?.href ?? null
    }]));
  const brief = document.querySelector('.agent-brief');
  if (brief) {
    const data = {
      ...handoff,
      guide:document.querySelector('link[rel=canonical]').href,
      task_url:document.querySelector('link[rel=alternate][type="application/json"]').href,
      markdown_url:document.querySelector('link[rel=alternate][type="text/markdown"]').href,
      brief:brief.querySelector('pre').textContent,
      actions:Array.from(brief.querySelectorAll('li code'),el=>el.textContent),
      verify:document.querySelector('.check p').textContent,
      stop:document.querySelector('.stop p').textContent
    };
    register('read_useless_os_task','Read the displayed public task, its checks and stop conditions. No authorization or execution.',
      {type:'object',properties:{},additionalProperties:false},async ()=>data);
  }
})();
