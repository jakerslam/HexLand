import type { WorldGraph } from '@hexlands/world';
import type { Structure } from '@hexlands/engine';
import { vegetationForWorld } from '../../../packages/renderer/src/terrain/forest/vegetationPlacement';
import { composeFarmland } from '../../../packages/renderer/src/terrain/farmland/farmlandComposition';
import { composePasture } from '../../../packages/renderer/src/terrain/pasture/pastureComposition';

type VegetationOptions = Parameters<typeof vegetationForWorld>[1];

// Retain the shared world-space forest lattice and its stable IDs. The native
// client instances trees, so the full strategic density can be used.
export function nativeWoodland(world: WorldGraph, options: VegetationOptions = {}) {
  return vegetationForWorld(world, { ...options, density: options.density ?? 1 });
}

// Select a stable, spatially distributed subset of the shared meadow cover.
// Hash quantized positions rather than array indices so edits to a neighboring
// building do not reshuffle the remaining grass.
function coverSample(seed: number, x: number, y: number) {
  let h = Math.imul(Math.round(x * 10000), 374761393) ^
    Math.imul(Math.round(y * 10000), 668265263) ^ seed;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export interface NativeCropPoint {
  kind: 'wheat' | 'grass'; x: number; y: number; rotation: number; scale: number; height: number;
}
export function nativeCropCover(world: WorldGraph, structures: Record<string, Structure> = {}, hidden = new Set<string>()) {
  return Object.values(world.tiles).flatMap<NativeCropPoint>(tile => {
    if (hidden.has(tile.id)) return [];
    if (tile.terrainId === 'farmland') {
      return composeFarmland(world, tile, { density: 1.3, structures }).plants
        .filter(p => !p.faded).map(p => ({
          kind: 'wheat' as const, x: p.x, y: p.y, rotation: p.rotation,
          scale: p.scale, height: p.height / .34
        }));
    }
    if (tile.terrainId === 'pasture') {
      return composePasture(world, tile, { grassDensity: 1, structures }).grass
        .filter(p => !p.faded && coverSample(world.seed, p.x, p.y) < .45)
        .map(p => ({
          kind: 'grass' as const, x: p.x, y: p.y, rotation: p.rotation,
          scale: p.scale, height: p.scale
        }));
    }
    return [];
  });
}
