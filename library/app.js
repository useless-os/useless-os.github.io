'use strict';

const byId = id => document.getElementById(id);
const tabs = Array.from(document.querySelectorAll('.map-head [aria-controls]'));
function choose(button) {
  for (const tab of tabs) {
    tab.setAttribute('aria-pressed', String(tab === button));
    byId(tab.getAttribute('aria-controls')).hidden = tab !== button;
  }
}
function openFlow() {
  const active = tabs.find(tab => '#' + tab.getAttribute('aria-controls') === location.hash);
  if (!active) return;
  choose(active);
  byId('flow').scrollIntoView?.({block:'start',behavior:'instant'});
}
for (const tab of tabs) tab.addEventListener('click', () => {
  choose(tab);
  history.replaceState(null,'','#' + tab.getAttribute('aria-controls'));
});
window.addEventListener('hashchange',openFlow);
openFlow();

const pageSize = 12;
let limit = pageSize;
let kind = 'all';
const query = byId('find');
const topic = byId('category');
const filters = Array.from(document.querySelectorAll('[data-kind]'));
const rows = Array.from(document.querySelectorAll('.recipes li'), item => ({
  item, group:item.dataset.group, topic:item.dataset.category,
  text:item.textContent.toLowerCase().replaceAll('-', ' ')
}));
const more = byId('more');
function draw() {
  for (const filter of filters) filter.setAttribute('aria-pressed',String(kind === filter.dataset.kind));
  const words = query.value.toLowerCase().replaceAll('-',' ').trim().split(/\s+/);
  let total = 0;
  for (const row of rows) {
    const matches = (kind === 'all' || kind === row.group) && (!topic.value || row.topic === topic.value)
      && words.every(word => row.text.includes(word));
    if (matches) total++;
    row.item.hidden = !matches || total > limit;
  }
  const visible = Math.min(limit,total);
  byId('count').textContent = total ? visible + ' of ' + total + (total === 1 ? ' skill' : ' skills') :
    'No matches. Try another name or topic.';
  byId('clear').hidden = !query.value && !topic.value && kind === 'all';
  more.hidden = visible === total;
  more.textContent = 'Show ' + Math.min(pageSize,total-visible) + ' more';
}
function refresh() { limit = pageSize; draw(); }
for (const filter of filters) filter.addEventListener('click', () => {
  kind = filter.dataset.kind;
  for (const option of topic.options) {
    option.disabled = !!option.value && kind !== 'all' &&
      !rows.some(row => row.group === kind && row.topic === option.value);
  }
  if (topic.selectedOptions[0]?.disabled) topic.value = '';
  refresh();
});
query.addEventListener('input',refresh);
topic.addEventListener('change',refresh);
more.addEventListener('click', () => {
  const previous = limit;
  limit += pageSize;
  draw();
  const first = rows.filter(row => !row.item.hidden)[previous]?.item;
  first?.querySelector('a').focus({preventScroll:true});
  first?.scrollIntoView?.({block:'nearest'});
});
byId('clear').addEventListener('click', () => {
  query.value = topic.value = '';
  filters[0].click();
  query.focus();
});
document.addEventListener('keydown', event => {
  if (event.key !== '/' || event.altKey || event.ctrlKey || event.metaKey ||
      event.target.matches?.('input,textarea,select,[contenteditable]')) return;
  event.preventDefault();
  query.focus();
});
draw();
