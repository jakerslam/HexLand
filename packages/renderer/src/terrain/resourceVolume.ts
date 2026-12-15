import type {HexTile} from '@hexlands/world';

/** A restrained visual abundance scale derived from a terrain tile's number token. */
export function resourceVolumeForTile(tile:Pick<HexTile,'numberToken'>):number{
 const token=Math.max(2,Math.min(12,tile.numberToken??7));
 return .65+(token-2)/10*.7;
}
