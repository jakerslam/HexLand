import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const webRequire=createRequire(new URL('../apps/web/package.json',import.meta.url));
const {createElement}=webRequire('react');
const {renderToStaticMarkup}=webRequire('react-dom/server');
import {ManualDiagram} from '../apps/web/src/ManualDiagram.tsx';

test('each manual illustration has an accessible title and visible caption',()=>{
 for(const kind of ['placement','shipping','development','logistics','expedition']){
  const html=renderToStaticMarkup(createElement(ManualDiagram,{kind}));
  assert.match(html,/<svg[^>]+role="img"/);
  assert.match(html,/<title id=/);
  assert.match(html,/<figcaption>[^<]+<\/figcaption>/);
 }
});
