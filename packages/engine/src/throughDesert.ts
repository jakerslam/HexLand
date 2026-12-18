import type {ResourceId,TerrainId,WorldGraph} from '@hexlands/world';
import {createCoastalWorld,shorePorts} from './headingNewShores';

/** Fixed board and regional rewards from the 2025 Through the Desert diagram. */
const land:readonly (readonly [string,TerrainId,number?,boolean?])[]=[
 ['0,-2','pasture',4,true],['1,-2','desert'],['3,-2','mountain',8],
 ['-1,-1','forest',3],['0,-1','desert'],['1,-1','forest',4],['3,-1','pasture',12],
 ['-2,0','farmland',6],['-1,0','desert'],['0,0','clay',5],['1,0','pasture',6],
 ['-1,1','mountain',3],['0,1','forest',10],['2,1','pasture',5,true],
 ['-3,2','forest',11],['-2,2','clay',6],['-1,2','farmland',2],['0,2','clay',9],
 ['-3,3','mountain',10],['-2,3','farmland',9],['-1,3','forest',8],['1,3','farmland',9],
 ['-3,4','pasture',8],['-2,4','pasture',4],['0,4','mountain',5],
];
export const DESERT_HOME='0,0',DESERT_ROBBER='0,-1',DESERT_PIRATE='1,-3';
export const DESERT_REGIONS:readonly (readonly string[])[]=[
 ['0,-2','-1,-1','-2,0'],['3,-2','3,-1'],['2,1'],['1,3','0,4'],
];
export const DESERT_MAIN=['1,-1','0,0','1,0','-1,1','0,1','-3,2','-2,2','-1,2','0,2','-3,3','-2,3','-1,3','-3,4','-2,4'];
const ports:readonly (readonly [string,string,ResourceId?])[]=[
 ['1,-1','2,-2','wood'],['-2,2','-2,1','wheat'],['-3,2','-4,3','wool'],
 ['0,1','1,1'],['0,2','0,3'],['-2,4','-1,4'],['-3,4','-4,4','ore'],['-3,4','-3,5','brick'],
];
export const createDesertWorld=(seed:number)=>createCoastalWorld(seed,land);
export const desertPorts=(world:WorldGraph)=>shorePorts(world,ports);
