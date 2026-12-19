import {performance} from 'node:perf_hooks';
import {generateWorld,applyGeographicalLayers,geographyPreset,generatePlanet,sampleTerrainHeight} from '@hexlands/world';
const config=geographyPreset('mountainous');
function measure(label:string,fn:()=>void){
 const start=performance.now(),before=process.memoryUsage().heapUsed;
 fn();
 console.log(JSON.stringify({label,ms:+(performance.now()-start).toFixed(2),heapDeltaMiB:+((process.memoryUsage().heapUsed-before)/1048576).toFixed(2)}));
}
for(const radius of [2,4,8])measure('flat radius '+radius,()=>{
 const world=applyGeographicalLayers(generateWorld(123,radius,{terrainCounts:{forest:4,farmland:4,pasture:4,clay:3,mountain:3,desert:1},productivityWeights:{5:1}}),config);
 for(let i=0;i<1000;i++)sampleTerrainHeight(world,(i%100)/100*radius,(i%71)/71*radius);
});
for(const resolution of [2,3,4])measure('sphere resolution '+resolution,()=>{generatePlanet({seed:123,resolution,geographyConfig:config});});
