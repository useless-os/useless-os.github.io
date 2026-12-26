// Update the reviewed product snapshot without touching the release source.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';

const [, , checkout] = process.argv;
assert(checkout,'Run node pin-main.mjs /path/to/main');
const git = (...args)=>execFileSync('git',['-C',checkout,...args],{encoding:'utf8'}).trim();
assert.match(git('remote','get-url','origin'),/^(?:git@github\.com:|https:\/\/github\.com\/)rpgeeganage\/useless_os(?:\.git)?$/i);
assert.equal(git('branch','--show-current'),'main','Review the product main checkout');
const head = git('rev-parse','HEAD');
assert.equal(head,git('rev-parse','origin/main'),'Fetch and review the published main branch first');
const workflow = new URL('./.github/workflows/pages.yml',import.meta.url);
const source = readFileSync(workflow,'utf8');
const pin = /(repository: rpgeeganage\/useless_os\n +ref: )[a-f0-9]{40}(?=\n +path: client\n)/g;
assert.equal([...source.matchAll(pin)].length,1,'Review the Pages checkout steps');
writeFileSync(workflow,source.replace(pin,(_,prefix)=>prefix+head));
console.log('Review the Pages workflow diff, then rebuild and test the website.');
