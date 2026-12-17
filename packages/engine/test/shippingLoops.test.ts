import test from 'node:test';
import assert from 'node:assert/strict';
import {closedShipRoutes,shipMovementReason,type MaritimeRouteState} from '../src/maritimeRoutes';

function loop(anchors:Record<string,{ownerId:string}>):MaritimeRouteState {
 const pairs=[['a','b'],['b','c'],['c','d'],['d','a']];
 const connections=Object.fromEntries(pairs.map(([a,b],i)=>['e'+i,{id:'e'+i,fromNodeId:a,toNodeId:b,adjacentTileIds:[]}]));
 const ships=Object.fromEntries(pairs.map((_,i)=>['e'+i,{connectionId:'e'+i,ownerId:'p',builtTurn:0}]));
 return {world:{connections},structures:anchors,roads:{},ships,pirateTileId:'none',turnCount:1} as unknown as MaritimeRouteState;
}
test('a loop returning to its only settlement opens only the two adjacent ships',()=>{
 const s=loop({a:{ownerId:'p'}});
 assert.equal(closedShipRoutes(s,'p').size,0);
 assert.equal(shipMovementReason(s,'p','e0'),undefined);
 assert.equal(shipMovementReason(s,'p','e3'),undefined);
 assert.match(shipMovementReason(s,'p','e1')!,/open end/);
});
test('an unanchored circle is open, while two settlements close both sides',()=>{
 const free=loop({});
 for(const id of Object.keys(free.ships))assert.equal(shipMovementReason(free,'p',id),undefined);
 const closed=loop({a:{ownerId:'p'},c:{ownerId:'p'}});
 for(const id of Object.keys(closed.ships))assert.match(shipMovementReason(closed,'p',id)!,/closed/);
});
test('an opposing settlement does not open a closed route',()=>{
 const s=loop({a:{ownerId:'p'},c:{ownerId:'p'},b:{ownerId:'q'}});
 assert.equal(closedShipRoutes(s,'p').size,4);
});
