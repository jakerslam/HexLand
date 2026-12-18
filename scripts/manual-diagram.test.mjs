import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {ManualDiagram} from '../apps/web/src/ManualDiagram.tsx';

test('each manual illustration has an accessible title and visible caption',()=>{
 for(const kind of ['placement','shipping','development','logistics','expedition']){
  const html=renderToStaticMarkup(createElement(ManualDiagram,{kind}));
  assert.match(html,/<svg[^>]+role="img"/);
  assert.match(html,/<title id=/);
  assert.match(html,/<figcaption>[^<]+<\/figcaption>/);
 }
});
