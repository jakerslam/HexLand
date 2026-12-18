import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const document=resolve(root,'docs/standard-rule-coverage.md');
const text=readFileSync(document,'utf8');

test('rule coverage has unique identifiers and evidence links resolve',()=>{
 const rows=text.split('\n').filter(line=>/^(CL|SF|CK|TB|EP)-[\w-]+ · /.test(line));
 const ids=rows.map(line=>line.split(' · ')[0]);
 assert.equal(new Set(ids).size,ids.length);
 for(const row of rows){
  assert.equal(row.split('|').length,6,row);
  if(row.endsWith('| Verified'))assert.match(row,/\.test\.ts\)/,row);
 }
 for(const match of text.matchAll(/\[[^\]]+\]\((\.\.?\/[^)#]+)(?:#[^)]*)?\)/g)){
  assert.ok(existsSync(resolve(dirname(document),match[1])),match[1]);
 }
});

test('every implemented progress card is indexed',()=>{
 const content=readFileSync(resolve(root,'packages/content/src/citiesKnights.ts'),'utf8');
 const decks=content.split('export const PROGRESS_DECKS = {')[1].split('} as const')[0];
 const cards=[...decks.matchAll(/(\w+):\d+/g)].map(match=>match[1]);
 for(const card of cards)assert.match(text,new RegExp('CK-(science|trade|politics)-'+card+' · '),card);
});
