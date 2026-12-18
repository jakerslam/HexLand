import test from 'node:test';
import assert from 'node:assert/strict';
import {CITY_IMPROVEMENT_NAMES,CITY_IMPROVEMENT_RULEBOOK_NAMES,DEVELOPMENT_TRACKS} from '../src/citiesKnights';

test('HexLand improvement names retain a corresponding official name at every level',()=>{
 assert.deepEqual(CITY_IMPROVEMENT_NAMES,{
  trade:['Market','Trading House','Merchant Guild','Bank','Commercial Center'],
  politics:['Town Hall','Church','Fortress','Cathedral','Council of Catan'],
  science:['Abbey','Library','Aqueduct','Theater','University']
 });
 for(const track of DEVELOPMENT_TRACKS){
  assert.equal(CITY_IMPROVEMENT_RULEBOOK_NAMES[track].length,5);
  assert.equal(new Set(CITY_IMPROVEMENT_NAMES[track]).size,5);
 }
 assert.equal(CITY_IMPROVEMENT_RULEBOOK_NAMES.trade[4],'Great Exchange');
 assert.equal(CITY_IMPROVEMENT_RULEBOOK_NAMES.politics[1],'Embassy');
 assert.equal(CITY_IMPROVEMENT_RULEBOOK_NAMES.science[0],'School');
});
