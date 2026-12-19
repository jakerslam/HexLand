import {createSphereTopology,matchSphereRegion,type WorldGraph} from '@hexlands/world';
export interface SphericalWorldConfig {seed:number;resolution:number;radiusMeters:number;centerCellId?:string}
/** Bind a canonical scenario board to an equivalent planetary patch. Terrain and rules remain scenario-defined. */
export function bindScenarioSphereRegion(world:WorldGraph,config:SphericalWorldConfig):void {

    if(!Number.isSafeInteger(config.seed)||!Number.isFinite(config.radiusMeters)||config.radiusMeters<=0)throw new Error('Invalid spherical world configuration.');
    const topology=createSphereTopology(config.resolution);
    const ids=Object.keys(topology.cells);
    const start=((config.seed%ids.length)+ids.length)%ids.length;
    const preferred=[12,42,43,123,124,163].map(i=>ids[i]).filter((id):id is string=>!!id);
    const offset=Math.abs(config.seed)%Math.max(1,preferred.length);
    const candidates=config.centerCellId?[config.centerCellId]:[...new Set([
      ...preferred.slice(offset),...preferred.slice(0,offset),...ids.slice(start),...ids.slice(0,start)
    ])].slice(0,96);
    let region:ReturnType<typeof matchSphereRegion>=null;
    for(const id of candidates){region=matchSphereRegion(topology,world,id);if(region)break;}
    if(!region)throw new Error('No graph-equivalent spherical region found within the search budget for this scenario board.');
    world.sphericalRegion={generatorVersion:1,planetId:`planet:1:${config.seed}:${config.resolution}`,planetSeed:config.seed,
      resolution:config.resolution,radiusMeters:config.radiusMeters,centerCellId:region.centerCellId,
      tileToCell:region.tileToCell,nodeToVertex:region.nodeToVertex,connectionToEdge:region.connectionToEdge,boundaryCellIds:region.boundaryCellIds};
}

export const bindClassicSphereRegion=bindScenarioSphereRegion;
