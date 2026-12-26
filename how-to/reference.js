// All checks and routes are present in the document without JavaScript.
const scopes = document.querySelector('.states');
if (scopes) {
  const choices = scopes.querySelectorAll('button');
  const entries = document.querySelectorAll('.ledger article');
  scopes.hidden = false;
  for (const choice of choices) choice.addEventListener('click',()=>{
    const scope = choice.dataset.scope;
    let shown = 0;
    for (const button of choices) button.setAttribute('aria-pressed',String(button===choice));
    for (const row of entries) {
      const state = row.dataset.state;
      row.hidden = !(scope==='All' || scope===state || (scope==='Open' && state!=='Passed'));
      if (!row.hidden) shown++;
    }
    for (const link of document.querySelectorAll('.jump a')) {
      const group = document.getElementById(link.hash.slice(1));
      group.hidden = link.hidden = !group.querySelector('article:not([hidden])');
    }
    scopes.querySelector('[role=status]').textContent = shown+(shown===1?' check':' checks');
  });
}
const routes = document.querySelector('.routes');
if (routes) {
  const options = routes.querySelectorAll('button');
  function selectRoute(active) {
    for (const option of options) {
      option.setAttribute('aria-pressed',String(option===active));
      document.getElementById(option.getAttribute('aria-controls')).hidden = option!==active;
    }
  }
  routes.hidden = false;
  for (const button of options) button.addEventListener('click',()=>selectRoute(button));
  selectRoute(options[0]);
}
