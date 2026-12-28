import {createGame,currentPlayer,dispatch,legalActions} from '../../packages/engine/src/index.ts';
import {playAiTurn} from '../../packages/ai/src/index.ts';
import {writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const out=resolve(process.env.HEX_CAPTURE_OUT??'/tmp/hexland-playable-landscape');mkdirSync(out,{recursive:true});
for(const seed of [123,789]){
 let g=createGame({seed,players:['A','B','C','D'].map(name=>({name,controller:'ai',strategy:'strong'}))});
 let saved=false;
 for(let i=0;i<1000;i++){
  if(g.phase==='playing'&&g.turnStep==='awaitRoll'&&g.round>=3){
   const p=currentPlayer(g),r=dispatch(g,{type:'rollDice',playerId:p.id});
   if(r.ok&&r.state.turnStep==='actions'&&currentPlayer(r.state).resources.wheat>p.resources.wheat){
    const candidates=legalActions(r.state).filter(c=>c.type==='buildRoad');
    if(candidates.length){
     g.players.forEach(p=>p.controller='human');const r2=dispatch(g,{type:'rollDice',playerId:p.id});if(!r2.ok)throw Error('fixture mismatch');
     const c=legalActions(r2.state).filter(c=>c.type==='buildRoad');
     writeFileSync(resolve(out,'fixture-'+seed+'.json'),JSON.stringify({game:g,roll:r2.state.lastRoll,expected:r2.state,actions:c}));
     console.log(seed,g.round,p.id,p.resources,r2.state.players[g.activePlayerIndex].resources,r2.state.lastRoll,c.slice(0,3));saved=true;break;
    }
   }
  }
  if(g.phase==='finished')break;
  const next=playAiTurn(g,12);if(next===g)break;g=next;
 }
 if(!saved)throw Error('No productive road fixture for '+seed);
}
