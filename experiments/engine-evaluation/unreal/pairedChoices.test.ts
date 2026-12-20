import test from 'node:test';
import assert from 'node:assert/strict';
import {commandRejectionReason,constructionSiteReason,dispatch,createCitiesScenario} from '../../../packages/engine/src/index';
import {createStandardMap,standardWorld} from './standardMaps';
import {gameChoices} from './gameChoices';
import {choiceTarget} from './choiceTargets';
import {secondaryChoice} from './pairedChoices';

test('road building supports a second road connected through the first',()=>{
 const map=createStandardMap({mode:'classic',scenario:'standard',seed:123,radius:3,geography:'legacy',binding:'flat'});
 if(map.kind!=='game')throw Error('Expected game');
 const state=map.state;
 state.activePlayerIndex=0;state.phase='playing';state.turnStep='actions';state.turnCount=3;
 state.players[0]!.developmentCards.push({id:'test-road',type:'roadBuilding',boughtTurn:0,played:false});
 const pairs=gameChoices(state,'p1').filter(c=>c.command.type==='playDevelopmentCard'&&c.command.roadConnectionIds?.length===2);
 assert.ok(pairs.length);
 const connected=pairs.find(({command:c})=>c.type==='playDevelopmentCard'&&
  !!constructionSiteReason(state,{type:'buildRoad',playerId:'p1',connectionId:c.roadConnectionIds![1]!}));
 assert.ok(connected,'second road can depend on first');
 const world=standardWorld(map);
 for(const {command} of pairs){
  assert.equal(commandRejectionReason(state,command),undefined);
  assert.ok(choiceTarget(world,command));
  assert.ok(choiceTarget(world,secondaryChoice(command)!));
 }
 assert.ok(dispatch(state,connected.command).ok);
});

test('two-tile progress cards expose both public targets',()=>{
 const c={type:'playProgress' as const,playerId:'p1',cardId:'inventor',
  choices:{tileIds:['0,0','1,0']}};
 assert.deepEqual(secondaryChoice(c),{tileId:'1,0'});
});

test('Cities & Knights road progress cards expose validated pairs',()=>{
 const state=createCitiesScenario('Progress cards',123),ck=state.citiesKnights!;
 state.activePlayerIndex=0;state.phase='playing';state.turnStep='actions';state.turnCount=4;
 const card=Object.values(ck.decks).flat().find(c=>c.type==='roadBuilding')!;
 for(const deck of Object.values(ck.decks)){const i=deck.indexOf(card);if(i>=0)deck.splice(i,1);}
 ck.hands.p1!.push(card);
 const pairs=gameChoices(state,'p1').filter(({command})=>command.type==='playProgress'&&
  command.cardId===card.id&&command.choices.connectionIds?.length===2);
 assert.ok(pairs.length);
 for(const {command} of pairs)assert.equal(commandRejectionReason(state,command),undefined);
});
