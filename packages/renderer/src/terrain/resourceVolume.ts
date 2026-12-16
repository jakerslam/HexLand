import type {HexTile} from '@hexlands/world';

/** Number of ways two dice can produce each Catan number token. */
const DICE_PIPS:Readonly<Record<number,number>>={2:1,3:2,4:3,5:4,6:5,7:0,8:5,9:4,10:3,11:2,12:1};

/** Likelihood rank for the tile's token, from 1 (rarest) to 5 (most common). */
export function resourcePipsForTile(tile:Pick<HexTile,'numberToken'>):number{
 return tile.numberToken===undefined?3:DICE_PIPS[tile.numberToken]??0;
}

/** A restrained visual abundance scale driven by dice odds, not token value. */
export function resourceVolumeForTile(tile:Pick<HexTile,'numberToken'>):number{
 return .65+(resourcePipsForTile(tile)/5)*.7;
}
