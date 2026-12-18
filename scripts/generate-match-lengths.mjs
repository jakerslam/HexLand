import {readFileSync,writeFileSync} from 'node:fs';

const read=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'));
const summary=read('docs/benchmarks/standard-scenarios/summary.json');
const lengths={};
for(const mode of ['classic','citiesKnights','seafarers']){
 const report=read('docs/benchmarks/standard-completion/'+mode+'.json');
 lengths[mode]={default:{rounds:report.averageRound,games:report.games}};
}
for(const report of summary.reports){
 const {mode,scenario,attempts,averageRound,averageTurns}=report;
 if(!Number.isFinite(averageRound)&&!Number.isFinite(averageTurns))throw Error('Missing measured duration');
 const rounds=averageRound??averageTurns/summary.expeditionPlayers;
 (lengths[mode]??={})[scenario]={rounds:Math.round(rounds*100)/100,games:attempts};
}
const output=JSON.stringify(lengths,null,2)+'\n';
const path=new URL('../apps/web/src/matchLengths.generated.json',import.meta.url);
if(process.argv.includes('--check')){
 if(readFileSync(path,'utf8')!==output)throw Error('Match length data needs regeneration.');
}else writeFileSync(path,output);
